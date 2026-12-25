const { test } = require("node:test")
const assert = require("node:assert/strict")
const { request, reports, alice, bob, tokenFor } = require("./helpers/testSetup")

test("history rejects non-integers, duplicates and out-of-range parameters", async () => {
    for (const query of ["page=0", "limit=-1", "page=2.5", "page=1&page=2", "page=abc",
        "page=1000001", "limit=21", "limit=", "limit=1e1"]) {
        await request("GET", "/interview/?" + query, 400, { token: tokenFor(alice) })
    }
})

test("history scopes queries, sorts ties, limits fields and handles empty pages", async t => {
    // Stub the collection so Mongoose still builds the real filter and pagination options.
    const rows = Array.from({ length: 13 }, (_, index) => ({ title: "Report " + (13 - index) }))
    const calls = []
    t.mock.method(reports.collection, "find", async (filter, options) => {
        const owner = String(filter.user)
        const { skip, limit, sort, projection } = options
        calls.push({ owner, skip, limit, sort, projection })
        return { toArray: async () => owner === alice ? rows.slice(skip, skip + limit) : [] }
    })
    t.mock.method(reports.collection, "countDocuments", async (filter, options) => {
        if (String(filter.user) !== alice) return 0
        return filter.resume ? options.limit : rows.length
    })
    for (const [query, owner, page, limit] of [
        ["", alice, 1, 6], ["?page=2", alice, 2, 6], ["?page=3", alice, 3, 6],
        ["?page=4", alice, 4, 6], ["?limit=20", alice, 1, 20], ["", bob, 1, 6]
    ]) {
        const { data } = await request("GET", "/interview/" + query, 200, { token: tokenFor(owner) })
        const totalReports = owner === alice ? 13 : 0
        assert.equal(data.comparisonEligibility, owner === alice ? 2 : 0)
        const skip = (page - 1) * limit
        assert.deepEqual(calls.at(-1), {
            owner, skip, limit, sort: { createdAt: -1, _id: -1 },
            projection: { title: 1, matchScore: 1, scoreType: 1, createdAt: 1 }
        })
        assert.deepEqual(data.pagination, { page, limit, totalReports, totalPages: Math.ceil(totalReports / limit) })
        assert.deepEqual(data.interviewReports, owner === alice ? rows.slice(skip, skip + limit) : [])
    }
})

test("only nonblank uploads owned by the caller count towards comparison", async t => {
    const rows = ["", "  ", "React"].map(resume => ({ resume }))
    const eligible = filter => {
        assert.equal(String(filter.user), alice)
        return filter.resume ? rows.filter(row => filter.resume.test(row.resume)) : rows
    }
    t.mock.method(reports.collection, "countDocuments", async filter => eligible(filter).length)
    t.mock.method(reports.collection, "find", async (filter, options) => {
        assert.equal(options.projection.resume, undefined)
        assert.equal(options.projection.jobDescription, filter.resume ? 1 : undefined)
        return { toArray: async () => eligible(filter).map(() => ({ title: "Developer" })) }
    })
    for (const uploadsOnly of [false, true]) {
        const { data } = await request("GET", "/interview/?uploadsOnly=" + uploadsOnly, 200, { token: tokenFor(alice) })
        assert.equal(data.comparisonEligibility, 1)
        assert.equal(data.pagination.totalReports, uploadsOnly ? 1 : 3)
        assert.equal(data.interviewReports.length, data.pagination.totalReports)
    }
})
