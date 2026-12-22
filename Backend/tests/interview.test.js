const { test } = require("node:test")
const assert = require("node:assert/strict")
const { request, reports, alice, tokenFor, generateContent, profile, aiReport } = require("./helpers/testSetup")

test("self-description alone generates and saves a normalized report for the caller", async t => {
    generateContent.mock.mockImplementationOnce(async () => ({ text: JSON.stringify(aiReport) }))
    t.mock.method(reports, "create", async data => data)
    const { data } = await request("POST", "/interview/", 201, { token: tokenFor(alice), body: profile })
    assert.equal(data.interviewReport.user, alice)
    assert.equal(data.interviewReport.resume, "")
    assert.equal(data.interviewReport.title, aiReport.job_title)
    assert.equal(data.interviewReport.matchScore, aiReport.match_score)
    assert.deepEqual(data.interviewReport.skillGaps, [])
})

test("incomplete inputs stop before Gemini", async () => {
    for (const body of [{ jobDescription: "role" }, { ...profile, jobDescription: " " },
        { ...profile, jobDescription: "x".repeat(5001) }, { ...profile, selfDescription: [] }]) {
        await request("POST", "/interview/", 400, { token: tokenFor(alice), body })
    }
    assert.equal(generateContent.mock.callCount(), 0)
})

test("invalid AI output is neither persisted nor exposed in responses or logs", async t => {
    const save = t.mock.method(reports, "create", async () => null)
    const logs = []
    for (const level of ["log", "error", "warn"]) {
        t.mock.method(console, level, (...args) => logs.push(args.join(" ")))
    }
    for (const text of ["", "PRIVATE_FIXTURE", '{"job_title":"PRIVATE_FIXTURE"}']) {
        generateContent.mock.mockImplementationOnce(async () => ({ text }))
        const { data } = await request("POST", "/interview/", 500, { token: tokenFor(alice), body: profile })
        assert.deepEqual(data, { message: "Something went wrong. Please try again." })
    }
    assert.equal(save.mock.callCount(), 0)
    assert(!logs.join(" ").includes("PRIVATE_FIXTURE"))
})
