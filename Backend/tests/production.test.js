const { test, before, after } = require("node:test")
const assert = require("node:assert/strict")
const { randomUUID } = require("node:crypto")
const { once } = require("node:events")
const { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } = require("node:fs")
const { tmpdir } = require("node:os")
const path = require("node:path")
const jwt = require("jsonwebtoken")

// This test file runs in its own process. No database or external services.
process.env.NODE_ENV = "production"
process.env.JWT_SECRET = randomUUID()
const origin = "https://example.org"
process.env.RENDER = "true"
process.env.RENDER_EXTERNAL_URL = origin
delete process.env.CLIENT_ORIGIN
process.env.MONGO_URI = "mongodb://127.0.0.1:1/unused"
process.env.PORT = "3000"
delete process.env.GOOGLE_GENAI_API_KEY
const app = require("../src/app")
const blacklist = require("../src/models/blacklist.model")
const reports = require("../src/models/interviewReport.model")
const users = require("../src/models/user.model")
const bcrypt = require("bcryptjs")
const user = "a".repeat(24)
const token = jwt.sign({ id: user }, process.env.JWT_SECRET)
const cookie = "token=" + token
const fixture = mkdtempSync(path.join(tmpdir(), "rolefold-test-"))
const index = path.join(fixture, "index.html")
let server, base
before(async () => {
    // Backend CI runs separately from the frontend build.
    writeFileSync(index, "<main>React entry</main>")
    app.set("frontendIndex", index)
    server = app.listen(0, "127.0.0.1")
    await once(server, "listening")
    base = "http://127.0.0.1:" + server.address().port
})
after(async () => {
    await new Promise(resolve => server.close(resolve))
    unlinkSync(index)
    rmdirSync(fixture)
})

test("production page refreshes serve React while APIs and missing files stay separate", async () => {
    for (const route of ["/", "/login", "/register", "/dashboard", "/interview/compare", "/interview/" + user + "?section=roadmap"]) {
        const response = await fetch(base + route)
        assert.equal(response.status, 200)
        assert.equal(await response.text(), "<main>React entry</main>")
    }
    for (const route of ["/api/unknown", "/assets/missing.js", "/src/app.js"]) {
        const response = await fetch(base + route, { headers: { accept: "text/html" } })
        assert.equal(response.status, 404)
        assert.deepEqual(await response.json(), { message: "Route not found." })
    }
    const auth = await fetch(base + "/api/auth/get-me")
    assert.equal(auth.status, 401)
    assert.match(auth.headers.get("content-type"), /application\/json/)
})

test("production rejects uploads, text generation and AI PDF export even when authenticated", async t => {
    assert.equal(require.cache[require.resolve("puppeteer")], undefined)
    t.mock.method(blacklist, "findOne", async () => null)
    for (const route of ["/", "/compare", "/resume/pdf/" + user]) {
        const body = new FormData()
        body.append("resume", new Blob(["invalid file"]), "resume.txt")
        const response = await fetch(base + "/api/interview" + route, { method: "POST", headers: { cookie, origin }, body })
        assert.equal(response.status, 403)
        assert.match((await response.json()).message, /public demo/)
    }
    const response = await fetch(base + "/api/interview/", {
        method: "POST", headers: { cookie, origin, "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: "React", selfDescription: "React" })
    })
    assert.equal(response.status, 403)
    assert.match((await response.json()).message, /public demo/)
    assert.equal(require.cache[require.resolve("puppeteer")], undefined)
})

test("a same-origin JSON comparison of saved reports still works", async t => {
    t.mock.method(blacklist, "findOne", async () => null)
    const ids = ["1".repeat(24), "2".repeat(24)]
    t.mock.method(reports.collection, "find", async () => ({
        toArray: async () => ids.map(_id => ({ _id, resume: "React", jobDescription: "React" }))
    }))
    const response = await fetch(base + "/api/interview/compare", {
        method: "POST", headers: { cookie, origin, "Content-Type": "application/json" },
        body: JSON.stringify({ previousReportId: ids[0], currentReportId: ids[1] })
    })
    assert.equal(response.status, 200)
    assert.equal((await response.json()).comparison.current.coveragePercent, 100)
})

test("production rejects missing, null and foreign origins on writes before parsing input", async () => {
    for (const method of ["POST", "PATCH", "DELETE"]) {
        for (const source of [undefined, "null", "https://example.org.invalid", "http://example.org"]) {
            const headers = { cookie, "Content-Type": "application/json" }
            if (source) headers.origin = source
            const response = await fetch(base + "/api/interview/report/" + user, { method, headers, body: "invalid" })
            assert.equal(response.status, 403)
            assert.deepEqual(await response.json(), { message: "Request origin not allowed." })
        }
    }
})

test("production login and logout set and clear the same secure host-only cookie", async t => {
    const password = "fictional-password"
    const hash = await bcrypt.hash(password, 4)
    t.mock.method(users, "findOne", async () => ({ _id: user, username: "Alex", password: hash }))
    t.mock.method(blacklist, "updateOne", async () => ({}))
    const login = await fetch(base + "/api/auth/login", {
        method: "POST", headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify({ email: "alex@example.org", password })
    })
    assert.equal(login.status, 200)
    const session = login.headers.get("set-cookie")
    const logout = await fetch(base + "/api/auth/logout", {
        method: "POST", headers: { origin, cookie: session.split(";")[0] }
    })
    assert.equal(logout.status, 200)
    const cleared = logout.headers.get("set-cookie")
    for (const value of [session, cleared]) {
        for (const flag of ["Secure", "HttpOnly", "SameSite=Lax", "Path=/"]) {
            assert(value.split("; ").includes(flag))
        }
        assert(!value.includes("Domain="))
    }
    assert(cleared.includes("Expires=Thu, 01 Jan 1970"))
})

test("one trusted hop separates clients and ignores earlier forwarded addresses", async () => {
    const attempt = ip => fetch(base + "/api/auth/register", {
        method: "POST", headers: { origin, "X-Forwarded-For": ip, "Content-Type": "application/json" }, body: "{}"
    })
    for (let i = 1; i <= 5; i++) {
        assert.equal((await attempt("192.0.2." + i + ", 198.51.100.1")).status, 400)
    }
    const blocked = await attempt("192.0.2.10, 198.51.100.1")
    assert.equal(blocked.status, 429)
    assert(Number(blocked.headers.get("retry-after")) > 0)
    assert.equal((await attempt("198.51.100.2")).status, 400)
})
