const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const { randomUUID } = require("node:crypto")
const { z } = require("zod")

const invalidLogin = "Invalid email or password"
const duplicateAccount = "Account already exists with this email address or username"
const caseInsensitive = { locale: "en", strength: 2 }
const loginSchema = z.object({
    email: z.string().trim().regex(z.regexes.html5Email),
    password: z.string().min(1)
})
const registrationSchema = z.object({
    username: z.string().trim().min(1).max(50),
    email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
    password: z.string().refine(value => value.trim() && Array.from(value).length >= 15 && !bcrypt.truncates(value))
})

const sessionSeconds = 24 * 60 * 60
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
}

function setAuthCookie(res, user) {
    // A login immediately after logout must not reuse a blacklisted token.
    const token = jwt.sign(
        { id: user._id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: sessionSeconds, jwtid: randomUUID() }
    )
    res.cookie("token", token, { ...cookieOptions, maxAge: sessionSeconds * 1000 })
}

/**
 * @name registerUserController
 * @description register a new user, expects username, email and password in the request body
 * @access Public
 */
async function registerUserController(req, res) {

    const parsed = registrationSchema.safeParse(req.body)
    if (!parsed.success) {
        const messages = {
            username: "Enter a username of up to 50 characters",
            email: "Enter a valid email address",
            password: "Use at least 15 characters and at most 72 bytes for your password"
        }
        const field = parsed.error.issues[0].path[0]
        return res.status(400).json({ message: messages[field] ?? "Please provide username, email and password" })
    }
    const { username, email, password } = parsed.data

    const isUserAlreadyExists = await userModel.findOne({
        $or: [ { username }, { email } ]
    }, null, { collation: caseInsensitive })

    if (isUserAlreadyExists) {
        return res.status(400).json({ message: duplicateAccount })
    }

    const hash = await bcrypt.hash(password, 10)

    let user
    try {
        user = await userModel.create({ username, email, password: hash })
    } catch (error) {
        // Another registration may have completed after the availability check.
        if (error.code === 11000) return res.status(400).json({ message: duplicateAccount })
        throw error
    }

    setAuthCookie(res, user)


    res.status(201).json({
        message: "User registered successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}


/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */
async function loginUserController(req, res) {

    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: invalidLogin })
    const { email, password } = parsed.data

    // Preserve distinct legacy accounts that differ only by email case.
    let user = await userModel.findOne({ email })
    if (!user) {
        const matches = await userModel.find({ email }).collation(caseInsensitive).limit(2)
        if (matches.length !== 1) return res.status(400).json({ message: invalidLogin })
        user = matches[0]
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
        return res.status(400).json({ message: invalidLogin })
    }

    setAuthCookie(res, user)
    res.status(200).json({
        message: "User loggedIn successfully.",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}


/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req, res) {
    const token = req.cookies.token

    if (token) {
        let decoded
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET)
        } catch (error) {
            // Invalid or expired cookies still need to be cleared.
            if (!(error instanceof jwt.JsonWebTokenError)) throw error
        }

        if (Number.isFinite(decoded?.exp)) {
            const expiresAt = new Date(decoded.exp * 1000)
            await tokenBlacklistModel.updateOne({ token }, { $set: { expiresAt } }, { upsert: true })
        }
    }

    res.clearCookie("token", cookieOptions)

    res.status(200).json({
        message: "User logged out successfully"
    })
}

/**
 * @name getMeController
 * @description get the current logged in user details.
 * @access private
 */
async function getMeController(req, res) {

    const user = await userModel.findById(req.user.id)
    if (!user) {
        res.clearCookie("token", cookieOptions)
        return res.status(401).json({ message: "Session is no longer valid." })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}



module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}
