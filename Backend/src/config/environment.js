class ConfigurationError extends Error {}

function parseOrigin(value) {
    let url
    try {
        url = new URL(value)
    } catch {
        throw new ConfigurationError("Set CLIENT_ORIGIN to the frontend origin, such as https://app.example.com.")
    }
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) {
        throw new ConfigurationError("CLIENT_ORIGIN must be an HTTP(S) origin without credentials, path, query or fragment.")
    }
    return url.origin
}

function readEnvironment(env) {
    const production = env.NODE_ENV === "production"
    const onRender = env.RENDER === "true"
    if (onRender && !production) {
        throw new ConfigurationError("Set NODE_ENV=production on Render to enforce public demo restrictions.")
    }
    const port = Number(env.PORT ?? 3000)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new ConfigurationError("PORT must be an integer between 1 and 65535.")
    }
    const defaultOrigin = onRender ? env.RENDER_EXTERNAL_URL : production ? "" : "http://localhost:5173"
    const clientOrigin = parseOrigin(env.CLIENT_ORIGIN ?? defaultOrigin)
    if (production && !clientOrigin.startsWith("https://")) {
        throw new ConfigurationError("CLIENT_ORIGIN must use HTTPS in production.")
    }
    const required = ["MONGO_URI", "JWT_SECRET"]
    if (!production) required.push("GOOGLE_GENAI_API_KEY")
    const missing = required.filter(key => !env[key]?.trim())
    if (missing.length) throw new ConfigurationError("Missing required settings: " + missing.join(", "))
    if (production && Buffer.byteLength(env.JWT_SECRET.trim()) < 32) {
        throw new ConfigurationError("Set JWT_SECRET to a random secret of at least 32 bytes in production.")
    }
    return { port, clientOrigin, trustProxy: onRender ? 1 : false }
}

module.exports = { readEnvironment, ConfigurationError }
