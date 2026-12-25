const { test } = require("node:test")
const assert = require("node:assert/strict")
const bcrypt = require("bcryptjs")
const { request, users, reports, alice, bob, tokenFor, profile, generateContent, aiReport } = require("./helpers/testSetup")

test("registration and failed logins have independent IP quotas", async t => {
    const password = "test-password-long"
    const user = { _id: alice, password: await bcrypt.hash(password, 4) }
    t.mock.method(users, "findOne", async () => user)
    const credentials = { email: "alex@example.invalid", username: "Alex", password }
    for (let i = 0; i < 5; i++) await request("POST", "/auth/register", 400, { body: credentials })
    await request("POST", "/auth/register", 429, { body: credentials })
    await request("POST", "/auth/login", 200, { body: credentials })
    for (let i = 0; i < 10; i++) {
        await request("POST", "/auth/login", 400, { body: { ...credentials, password: "wrong" } })
    }
    const blocked = await request("POST", "/auth/login", 429, { body: credentials })
    assert(Number(blocked.headers.get("retry-after")) > 0)
    const later = Date.now() + 16 * 60 * 1000
    t.mock.method(Date, "now", () => later)
    await request("POST", "/auth/login", 200, { body: credentials })
})

test("AI quotas follow users across sessions, remain independent and reset hourly", async t => {
    const token = tokenFor(alice)
    const other = tokenFor(bob)
    generateContent.mock.mockImplementation(async () => ({ text: JSON.stringify(aiReport) }))
    t.mock.method(reports, "create", async data => data)
    for (let i = 0; i < 10; i++) await request("POST", "/interview/", 201, { token, body: profile })
    await request("POST", "/interview/", 429, { token: tokenFor(alice), body: profile })
    assert.equal(generateContent.mock.callCount(), 10)
    await request("POST", "/interview/", 201, { token: other, body: profile })

    // Invalid IDs exercise the PDF route without launching ten browsers.
    const path = "/interview/resume/pdf/invalid"
    for (let i = 0; i < 10; i++) await request("POST", path, 400, { token })
    await request("POST", path, 429, { token })
    await request("POST", path, 400, { token: other })
    const later = Date.now() + 61 * 60 * 1000
    t.mock.method(Date, "now", () => later)
    await request("POST", "/interview/", 201, { token, body: profile })
    await request("POST", path, 400, { token })
})
