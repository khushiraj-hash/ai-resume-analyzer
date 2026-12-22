// Express identifies error handlers by their four parameters.
function handleError(error, req, res, next) {
    const status = [error?.status, error?.statusCode, res.statusCode]
        .find(code => Number.isInteger(code) && code >= 400 && code <= 599) ?? 500

    // Use the route pattern only. URLs, exception text and bodies may contain user data.
    console.error("Request failed", req.method, req.route?.path ?? "unmatched", status)
    if (res.headersSent) {
        // A partial PDF cannot be replaced with JSON or safely completed.
        return res.destroy()
    }

    res.status(status).json({ message: "Something went wrong. Please try again." })
}

module.exports = handleError
