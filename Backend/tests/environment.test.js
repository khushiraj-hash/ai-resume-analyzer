const { test } = require("node:test")
const assert = require("node:assert/strict")
const { readEnvironment, ConfigurationError } = require("../src/config/environment")

const config = {
    NODE_ENV: "production", PORT: "8080", CLIENT_ORIGIN: "https://example.org/",
    JWT_SECRET: "PRIVATE_FIXTURE".repeat(3), MONGO_URI: "mongodb://PRIVATE_FIXTURE",
    GOOGLE_GENAI_API_KEY: "PRIVATE_FIXTURE"
}

test("ordinary production and local development do not trust forwarded headers", () => {
    assert.deepEqual(readEnvironment(config), { port: 8080, clientOrigin: "https://example.org", trustProxy: false })
    assert.deepEqual(readEnvironment({ ...config, NODE_ENV: "development", PORT: undefined, CLIENT_ORIGIN: undefined }),
        { port: 3000, clientOrigin: "http://localhost:5173", trustProxy: false })
})

test("Render uses one proxy and the public HTTPS URL unless explicitly overridden", () => {
    const render = { ...config, RENDER: "true", CLIENT_ORIGIN: undefined, RENDER_EXTERNAL_URL: "https://demo.onrender.com" }
    assert.deepEqual(readEnvironment(render), { port: 8080, clientOrigin: render.RENDER_EXTERNAL_URL, trustProxy: 1 })
    assert.equal(readEnvironment({ ...render, CLIENT_ORIGIN: config.CLIENT_ORIGIN }).clientOrigin, "https://example.org")
    assert.throws(() => readEnvironment({ ...render, NODE_ENV: "development" }), /NODE_ENV/)
    assert.throws(() => readEnvironment({ ...render, RENDER_EXTERNAL_URL: undefined }), /CLIENT_ORIGIN/)
    assert.throws(() => readEnvironment({ ...config, CLIENT_ORIGIN: "http://example.org" }), /HTTPS/)
})

test("invalid startup settings identify the field without printing credentials", () => {
    for (const [key, value] of [["MONGO_URI", ""], ["JWT_SECRET", undefined], ["JWT_SECRET", "PRIVATE_FIXTURE"],
        ["CLIENT_ORIGIN", undefined], ["CLIENT_ORIGIN", "https://PRIVATE_FIXTURE@example.org"],
        ["PORT", "65536"]]) {
        assert.throws(() => readEnvironment({ ...config, [key]: value }), error =>
            error instanceof ConfigurationError && error.message.includes(key) && !error.message.includes("PRIVATE_FIXTURE"))
    }
})

test("the production demo needs no Gemini key, while local generation requires one", () => {
    const demo = { ...config, GOOGLE_GENAI_API_KEY: undefined }
    assert.equal(readEnvironment(demo).port, 8080)
    assert.throws(() => readEnvironment({ ...demo, NODE_ENV: "development" }), /GOOGLE_GENAI_API_KEY/)
})
