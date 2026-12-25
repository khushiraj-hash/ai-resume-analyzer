const { rateLimit } = require("express-rate-limit")

const hour = 60 * 60 * 1000
const defaults = {
    standardHeaders: "draft-8",
    legacyHeaders: false,
    windowMs: hour,
    limit: 10
}

// Public routes use the client's IP. Successful logins don't count as failures.
const loginLimit = rateLimit({
    ...defaults,
    windowMs: 15 * 60 * 1000,
    skipSuccessfulRequests: true,
    message: { message: "Too many failed login attempts. Please try again later." }
})

const registrationLimit = rateLimit({
    ...defaults,
    limit: 5,
    message: { message: "Too many registration attempts. Please try again later." }
})

// Each instance has its own counter. Authentication must run first.
function userLimit(action) {
    return rateLimit({
        ...defaults,
        keyGenerator: req => req.user.id,
        message: { message: `Too many ${action} requests. Please try again later.` }
    })
}

module.exports = {
    loginLimit,
    registrationLimit,
    reportLimit: userLimit("interview report"),
    pdfLimit: userLimit("resume PDF"),
    comparisonUploadLimit: userLimit("comparison upload")
}
