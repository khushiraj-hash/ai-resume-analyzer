const { test } = require("node:test")
const assert = require("node:assert/strict")
const { PDFParse } = require("pdf-parse")
const { request, reports, tokenFor, alice, bob, reportId, generateContent, aiReport, profile } = require("./helpers/testSetup")
const { generateInterviewReport } = require("../src/services/ai.service")

const post = (body, status) => request("POST", "/interview/", status, { token: tokenFor(alice), body })
const download = status => request("POST", "/interview/resume/pdf/" + reportId, status, { token: tokenFor(bob) })

function upload(fields) {
    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) form.append(key, value)
    form.append("resume", new Blob(["%PDF-test"], { type: "application/pdf" }), "resume.pdf")
    return form
}

test("oversized inputs stop before Gemini and the exact text limits are inclusive", async t => {
    let text = "x".repeat(30001)
    t.mock.method(PDFParse.prototype, "getText", async () => ({ pages: [{ text }] }))
    t.mock.method(PDFParse.prototype, "destroy", async () => {})
    t.mock.method(reports, "create", async data => data)
    await post({ ...profile, selfDescription: "x".repeat(5001) }, 413)
    await post(upload({ ...profile, selfDescription: "x".repeat(25000) }), 413)
    await post(upload(profile), 413)
    assert.equal(generateContent.mock.callCount(), 0)
    text = "x".repeat(30000)
    generateContent.mock.mockImplementationOnce(async () => ({ text: JSON.stringify(aiReport) }))
    await post(upload({ ...profile, selfDescription: "x".repeat(5000) }), 201)
    assert.equal(generateContent.mock.callCount(), 1)
})

test("comparison and PDF download guard uploaded and previously stored text", async t => {
    const row = { _id: reportId, resume: "React", jobDescription: "React" }
    t.mock.method(reports.collection, "find", async () => ({ toArray: async () => [row] }))
    t.mock.method(reports, "findOne", async () => row)
    const text = "x".repeat(30001)
    t.mock.method(PDFParse.prototype, "getText", async () => ({ pages: [{ text }] }))
    t.mock.method(PDFParse.prototype, "destroy", async () => {})
    const compare = () => request("POST", "/interview/compare", 413, {
        token: tokenFor(alice), body: upload({ previousReportId: reportId })
    })
    await compare()
    row.resume = text
    await compare()
    await download(413)
    row.resume = "React"
    row.selfDescription = "x".repeat(5001)
    await download(413)
    assert.equal(generateContent.mock.callCount(), 0)
})

test("a stalled provider is aborted at the shared deadline even if it never resolves", async t => {
    const original = setTimeout
    t.mock.method(global, "setTimeout", (fn, ms, ...args) => original(fn, ms === 60000 ? 10 : ms, ...args))
    generateContent.mock.mockImplementationOnce(() => new Promise(() => {}))
    const { data } = await post(profile, 504)
    assert.equal(data.message, "Something went wrong. Please try again.")
    assert.equal(generateContent.mock.calls[0].arguments[0].config.abortSignal.aborted, true)
    assert.equal(generateContent.mock.callCount(), 1)
})

test("transient provider errors have three total attempts with no nested SDK retries", async () => {
    for (let i = 0; i < 3; i++) {
        generateContent.mock.mockImplementationOnce(async () => {
            throw Object.assign(new Error("temporary"), { status: 503 })
        }, i)
    }
    await assert.rejects(generateInterviewReport(profile), { status: 503 })
    assert.equal(generateContent.mock.callCount(), 3)
    for (const call of generateContent.mock.calls) {
        assert.equal(call.arguments[0].config.httpOptions.retryOptions.attempts, 1)
        assert.equal(call.arguments[0].config.abortSignal, generateContent.mock.calls[0].arguments[0].config.abortSignal)
    }
})

test("a third PDF is refused before Gemini and both failed jobs release their slots", { timeout: 15000 }, async t => {
    t.mock.method(reports, "findOne", async () => profile)
    const ready = Promise.withResolvers()
    const release = Promise.withResolvers()
    let started = 0
    for (let i = 0; i < 2; i++) {
        generateContent.mock.mockImplementationOnce(async () => {
            if (++started === 2) ready.resolve()
            await release.promise
            return { text: "" }
        }, i)
    }
    const jobs = Promise.all([download(500), download(500)])
    try {
        await ready.promise
        await download(503)
        assert.equal(generateContent.mock.callCount(), 2)
    } finally {
        release.resolve()
        await jobs
    }
    generateContent.mock.mockImplementationOnce(async () => ({ text: "" }))
    await download(500)
    assert.equal(generateContent.mock.callCount(), 3)
})
