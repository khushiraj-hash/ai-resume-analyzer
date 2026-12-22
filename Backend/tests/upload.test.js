const { test } = require("node:test")
const assert = require("node:assert/strict")
const puppeteer = require("puppeteer")
const { request, reports, tokenFor, alice, generateContent, aiReport } = require("./helpers/testSetup")

const limit = 3 * 1024 * 1024

function upload(bytes, status, name = "resume.pdf", type = "application/pdf") {
    const body = new FormData()
    body.append("jobDescription", "Backend developer")
    body.append("resume", new Blob([bytes], { type }), name)
    return request("POST", "/interview/", status, { body, token: tokenFor(alice) })
}

test("unsupported, empty, oversized and corrupted files stop before AI", async () => {
    await upload("%PDF-", 415, "resume.docx")
    await upload("%PDF-", 415, "resume.pdf", "text/plain")
    await upload("not a PDF", 415)
    await upload("", 415)
    await upload(Buffer.alloc(limit + 1), 413)
    await upload("%PDF-1.7 broken", 422)
    assert.equal(generateContent.mock.callCount(), 0)
})

test("blank PDF fails and a readable PDF at exactly 3 MB is accepted", async t => {
    const browser = await puppeteer.launch()
    t.after(() => browser.close())
    const page = await browser.newPage()
    await upload(await page.pdf(), 422)
    assert.equal(generateContent.mock.callCount(), 0)
    await page.setContent("<p>Alex Developer</p>")
    const pdf = Buffer.from(await page.pdf())
    const padded = Buffer.concat([pdf, Buffer.alloc(limit - pdf.length, 32)])
    generateContent.mock.mockImplementationOnce(async () => ({ text: JSON.stringify(aiReport) }))
    t.mock.method(reports, "create", async data => data)
    const { data } = await upload(padded, 201)
    assert.equal(data.interviewReport.resume, "Alex Developer")
    assert.equal(generateContent.mock.callCount(), 1)
})
