const { test } = require("node:test")
const assert = require("node:assert/strict")
const { request, reports, alice, bob, tokenFor, reportId, generateContent } = require("./helpers/testSetup")

test("reading, exporting and deleting a report all require its owner", async t => {
    const filters = []
    t.mock.method(reports, "findOne", async filter => { filters.push(filter); return null })
    t.mock.method(reports, "deleteOne", async filter => { filters.push(filter); return { deletedCount: 0 } })

    for (const [method, base] of [
        ["GET", "/interview/report/"], ["POST", "/interview/resume/pdf/"], ["DELETE", "/interview/report/"]
    ]) {
        await request(method, base + reportId, 401)
        await request(method, base + "bad-id", 400, { token: tokenFor(alice) })
        const result = await request(method, base + reportId, 404, { token: tokenFor(bob) })
        assert.equal(result.data.message, "Interview report not found.")
    }
    assert.equal(filters.length, 3)
    for (const filter of filters) assert.deepEqual(filter, { _id: reportId, user: bob })
    assert.equal(generateContent.mock.callCount(), 0)
})

test("an owner can read and delete a report once", async t => {
    const token = tokenFor(alice)
    let report = { _id: reportId, user: alice }
    t.mock.method(reports, "findOne", async () => report)
    t.mock.method(reports, "deleteOne", async filter => {
        assert.deepEqual(filter, { _id: reportId, user: alice })
        const deletedCount = report ? 1 : 0
        report = null
        return { deletedCount }
    })
    const path = "/interview/report/" + reportId
    await request("GET", path, 200, { token })
    await request("DELETE", path, 200, { token })
    await request("DELETE", path, 404, { token })
    await request("GET", path, 404, { token })
})
