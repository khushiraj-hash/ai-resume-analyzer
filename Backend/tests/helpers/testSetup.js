const { before, after, beforeEach, mock } = require("node:test")
const { once } = require("node:events")
const { randomUUID } = require("node:crypto")
const assert = require("node:assert/strict")
const jwt = require("jsonwebtoken")

// Each test file runs in its own Node process. Never load server.js or .env.
process.env.NODE_ENV = "test"
process.env.JWT_SECRET = randomUUID()
process.env.CLIENT_ORIGIN = "http://localhost:5173"
process.env.PORT = "3000"
process.env.MONGO_URI = "mongodb://127.0.0.1:1/unused"
process.env.GOOGLE_GENAI_API_KEY = "unused-test-key"
require("mongoose").set("bufferCommands", false)

// Replace the provider before the AI service creates its client.
const generateContent = mock.fn(async () => { throw new Error("Unexpected Gemini request") })
require.cache[require.resolve("@google/genai")] = {
    loaded: true,
    exports: { GoogleGenAI: class { models = { generateContent } } }
}

const app = require("../../src/app")
const blacklist = require("../../src/models/blacklist.model")
const reports = require("../../src/models/interviewReport.model")
const users = require("../../src/models/user.model")
const alice = "a".repeat(24)
const bob = "b".repeat(24)
const reportId = "1".repeat(24)
const tokenFor = (id, expiresIn = "1d") => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn, jwtid: randomUUID() })

let server
before(async () => {
    server = app.listen(0, "127.0.0.1")
    await once(server, "listening")
})
after(() => new Promise(resolve => server.close(resolve)))
beforeEach(t => {
    generateContent.mock.resetCalls()
    t.mock.method(blacklist, "findOne", async () => null)
})

async function request(method, path, status, { token, body } = {}) {
    const headers = {}
    if (token) headers.cookie = "token=" + token
    if (body && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json"
        body = JSON.stringify(body)
    }
    const url = "http://127.0.0.1:" + server.address().port + "/api" + path
    const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(30000) })
    const data = res.status === 204 ? null : res.headers.get("content-type")?.includes("application/pdf")
        ? Buffer.from(await res.arrayBuffer()) : await res.json()
    assert.equal(res.status, status, method + " " + path)
    return { data, headers: res.headers }
}

const profile = { jobDescription: "React developer", selfDescription: "Alex builds React apps" }
const aiReport = {
    job_title: "Developer", technical_questions: [], behavioral_questions: [],
    missing_or_weak_skills: [], preparation_plan: []
}

module.exports = {
    request, generateContent, blacklist, reports, users, alice, bob, reportId, tokenFor, profile, aiReport
}
