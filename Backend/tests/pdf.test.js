const { test } = require("node:test")
const assert = require("node:assert/strict")
const { PDFParse } = require("pdf-parse")
const { request, reports, alice, tokenFor, reportId, generateContent } = require("./helpers/testSetup")
const { generateResumePdf } = require("../src/services/ai.service")
const { createResumeHtml } = require("../src/templates/resume.template")

test("template escapes text, blocks external resources and omits missing sections", () => {
    const html = createResumeHtml({
        fullName: "A & B", projects: [{ name: "<b>Example</b>", highlights: ["<img src=x>"] }]
    })
    assert.match(html, /A &amp; B/)
    assert.match(html, /&lt;b&gt;Example&lt;\/b&gt;/)
    assert.match(html, /&lt;img src=x&gt;/)
    assert.match(html, /default-src 'none'/)
    assert.doesNotMatch(html, /<img|<h2>Experience|undefined/)
})

test("Gemini gets a compact schema but local validation still enforces strict limits", async () => {
    for (const extra of [{ html: "unexpected" }, { skills: Array(41).fill("React") }, { summary: "a".repeat(801) }]) {
        const text = JSON.stringify({ fullName: "Alex", skills: ["React"], ...extra })
        generateContent.mock.mockImplementationOnce(async () => ({ text }))
        await assert.rejects(generateResumePdf({ resume: "Alex" }), /Invalid or excessive/)
    }
    const schema = generateContent.mock.calls[0].arguments[0].config.responseJsonSchema
    assert.equal(schema.properties.projects.items.properties.name.type, "string")
    assert(!JSON.stringify(schema).includes("maxItems"))
})

test("owner receives a downloadable PDF with selectable, escaped text", async t => {
    t.mock.method(reports, "findOne", async () => ({ resume: "Alex", jobDescription: "Developer" }))
    const text = JSON.stringify({ fullName: "Alex <Developer>", skills: ["C++", "R&D"] })
    generateContent.mock.mockImplementationOnce(async () => ({ text }))
    const { data, headers } = await request("POST", "/interview/resume/pdf/" + reportId, 200, {
        token: tokenFor(alice)
    })
    assert.equal(headers.get("content-type"), "application/pdf")
    assert(headers.get("content-disposition").includes("resume_" + reportId + ".pdf"))
    assert.equal(data.subarray(0, 5).toString(), "%PDF-")
    const parser = new PDFParse({ data: new Uint8Array(data) })
    t.after(() => parser.destroy())
    const result = await parser.getText()
    assert.match(result.text, /Alex <Developer>/)
    assert.match(result.text, /R&D/)
})
