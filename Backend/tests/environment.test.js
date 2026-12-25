const { test } = require("node:test")
const assert = require("node:assert/strict")
const { readEnvironment, ConfigurationError } = require("../src/config/environment")

const config = {
    NODE_ENV: "production", PORT: "8080", CLIENT_ORIGIN: "https://example.org/",
    JWT_SECRET: "PRIVATE_FIXTURE".repeat(3), MONGO_URI: "mongodb://PRIVATE_FIXTURE",
    GOOGLE_GENAI_API_KEY: "PRIVATE_FIXTURE"
}

test("valid settings expose only port and client origin", () => {
    assert.deepEqual(readEnvironment(config), { port: 8080, clientOrigin: "https://example.org" })
    assert.deepEqual(readEnvironment({ ...config, NODE_ENV: "development", PORT: undefined, CLIENT_ORIGIN: undefined }),
        { port: 3000, clientOrigin: "http://localhost:5173" })
})

test("invalid startup settings identify the field without printing credentials", () => {
    for (const [key, value] of [["MONGO_URI", ""], ["JWT_SECRET", undefined], ["JWT_SECRET", "PRIVATE_FIXTURE"],
        ["GOOGLE_GENAI_API_KEY", " "], ["CLIENT_ORIGIN", undefined], ["CLIENT_ORIGIN", "https://PRIVATE_FIXTURE@example.org"],
        ["PORT", "65536"]]) {
        assert.throws(() => readEnvironment({ ...config, [key]: value }), error =>
            error instanceof ConfigurationError && error.message.includes(key) && !error.message.includes("PRIVATE_FIXTURE"))
    }
})
