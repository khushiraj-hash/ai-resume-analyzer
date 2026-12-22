const production = process.env.NODE_ENV === "production"
const port = Number(process.env.PORT ?? 3000)
const clientOrigin = process.env.CLIENT_ORIGIN ?? (production ? "" : "http://localhost:5173")

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.")
}

function parseOrigin(value) {
    let url
    try {
        url = new URL(value)
    } catch {
        throw new Error("Set CLIENT_ORIGIN to the frontend origin, such as https://app.example.com.")
    }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) {
        throw new Error("CLIENT_ORIGIN must be an HTTP(S) origin without credentials, path, query or fragment.")
    }
    return url.origin
}

module.exports = { port, clientOrigin: parseOrigin(clientOrigin) }
