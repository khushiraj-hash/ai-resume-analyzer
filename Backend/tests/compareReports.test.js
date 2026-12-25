const { test } = require("node:test")
const assert = require("node:assert/strict")
const puppeteer = require("puppeteer")
const { request, reports, alice, bob, tokenFor, generateContent } = require("./helpers/testSetup")

const previous = { _id: "c".repeat(24), resume: "Private Alice React", jobDescription: "Private role React" }
const current = { _id: "d".repeat(24), resume: "Private Alice Java", jobDescription: "Private role Java" }
const ids = { previousReportId: previous._id.toUpperCase(), currentReportId: current._id }
const compare = (status, body = ids) => request("POST", "/interview/compare", status, { token: tokenFor(alice), body })

function mockReports(t, rows) {
    return t.mock.method(reports.collection, "find", async (filter, options) => {
        assert.deepEqual(options.projection, { resume: 1, jobDescription: 1 })
        const selected = filter._id.$in.map(String)
        return { toArray: async () => rows.filter(row =>
            selected.includes(row._id) && String(filter.user) === (row.user ?? alice)
        ) }
    })
}

test("custom descriptions are validated and applied to both saved resumes", async t => {
    const find = mockReports(t, [previous, current])
    for (const jobDescription of [" ", [], "a".repeat(5001), undefined]) {
        await compare(400, { ...ids, target: "custom", jobDescription })
    }
    assert.equal(find.mock.callCount(), 0)
    const { data } = await compare(200, { ...ids, target: "custom", jobDescription: "React and Java" })
    assert.equal(data.comparison.changeInPercentagePoints, 0)
    assert.deepEqual(data.comparison.newlyMatched, ["Java"])
})

test("temporary PDF comparisons require an owned baseline, validate the file and never save or call AI", async t => {
    mockReports(t, [previous, { ...current, user: bob }])
    const save = t.mock.method(reports, "create", async () => null)
    function upload(bytes, status, fields = {}) {
        const body = new FormData()
        for (const [name, value] of Object.entries({ previousReportId: previous._id, ...fields })) {
            body.append(name, value)
        }
        body.append("resume", new Blob([bytes], { type: "application/pdf" }), "new.pdf")
        return compare(status, body)
    }
    await upload("bad", 415)
    await upload(Buffer.alloc(3 * 1024 * 1024 + 1), 413)
    await upload("%PDF-broken", 404, { previousReportId: current._id })
    await upload("%PDF-broken", 400, { currentReportId: current._id })
    await upload("%PDF-broken", 400, { target: "current" })
    await upload("%PDF-broken", 422)
    const browser = await puppeteer.launch()
    t.after(() => browser.close())
    const page = await browser.newPage()
    await page.setContent("<p>Private PDF React Docker</p>")
    const pdf = await page.pdf()
    const saved = await upload(pdf, 200)
    assert.equal(saved.data.target, "previous")
    assert.equal(saved.data.comparison.changeInPercentagePoints, 0)
    const { data } = await upload(pdf, 200, { target: "custom", jobDescription: "React Docker" })
    assert.deepEqual(data.comparison.newlyMatched, ["Docker"])
    assert.doesNotMatch(JSON.stringify(data), /Private/)
    assert.equal(save.mock.callCount(), 0)
    assert.equal(generateContent.mock.callCount(), 0)
})

test("comparison requires authentication and validates both IDs and target before querying", async t => {
    const find = mockReports(t, [])
    await request("POST", "/interview/compare", 401, { body: ids })
    for (const body of [{}, { ...ids, previousReportId: "bad" }, { ...ids, currentReportId: previous._id },
        { ...ids, currentReportId: { $ne: null } }, { ...ids, target: "other" }]) {
        await compare(400, body)
    }
    assert.equal(find.mock.callCount(), 0)
})

test("comparison preserves requested order and uses one job without returning private text", async t => {
    mockReports(t, [current, previous])
    for (const [target, change] of [[undefined, 100], ["previous", -100]]) {
        const { data } = await compare(200, { ...ids, target })
        assert.equal(data.target, target ?? "current")
        assert.equal(data.comparison.changeInPercentagePoints, change)
        assert.doesNotMatch(JSON.stringify(data), /Private|Alice/)
    }
    assert.equal(generateContent.mock.callCount(), 0)
})

test("foreign reports in either position are indistinguishable from missing reports", async t => {
    mockReports(t, [previous, { ...current, user: bob }])
    const missing = await compare(404, { ...ids, currentReportId: "e".repeat(24) })
    const foreign = await compare(404)
    const reversed = await compare(404, { previousReportId: current._id, currentReportId: previous._id })
    assert.deepEqual(foreign.data, missing.data)
    assert.deepEqual(reversed.data, missing.data)
})

test("self-description-only reports and blank targets cannot be compared", async t => {
    const row = { ...current, resume: "" }
    mockReports(t, [previous, row])
    await compare(422)
    row.resume = current.resume
    row.jobDescription = " "
    await compare(422)
    await compare(200, { ...ids, target: "previous" })
})
