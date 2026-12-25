const { test } = require("node:test")
const assert = require("node:assert/strict")
const jwt = require("jsonwebtoken")
const { request, users, blacklist, alice, tokenFor } = require("./helpers/testSetup")

const account = { username: "Alex", email: "alex@example.invalid", password: "fictional-password" }

test("registration hashes passwords and login issues a protected one-day cookie", async t => {
    let saved
    t.mock.method(users, "findOne", async () => saved)
    t.mock.method(users, "create", async data => saved = { ...data, _id: alice })
    t.mock.method(users, "findById", async id => id === alice ? saved : null)
    await request("POST", "/auth/register", 400, { body: {} })
    const registered = await request("POST", "/auth/register", 201, { body: account })
    assert.notEqual(saved.password, account.password)
    assert.equal(registered.data.user.password, undefined)
    await request("POST", "/auth/register", 400, { body: account })
    await request("POST", "/auth/login", 400, { body: { ...account, password: "wrong" } })
    const login = await request("POST", "/auth/login", 200, { body: account })
    for (const response of [registered, login]) {
        const cookie = response.headers.get("set-cookie")
        assert.match(cookie, /HttpOnly/)
        assert.match(cookie, /SameSite=Lax/)
        assert.match(cookie, /Max-Age=86400/)
        const token = cookie.split(";")[0].slice("token=".length)
        const me = await request("GET", "/auth/get-me", 200, { token })
        assert.equal(me.data.user.id, alice)
    }
})

test("a duplicate created during registration returns the normal account error", async t => {
    t.mock.method(users, "findOne", async () => null)
    t.mock.method(users, "create", async () => { throw Object.assign(new Error(), { code: 11000 }) })
    const { data } = await request("POST", "/auth/register", 400, { body: account })
    assert.equal(data.message, "Account already exists with this email address or username")
})

test("logout revokes a token until its signed expiration and clears the cookie", async t => {
    const token = tokenFor(alice, 900)
    const revoked = new Map()
    blacklist.findOne.mock.mockImplementation(async filter => revoked.has(filter.token))
    t.mock.method(blacklist, "updateOne", async (filter, update, options) => {
        assert.equal(options.upsert, true)
        revoked.set(filter.token, update.$set.expiresAt)
    })
    const result = await request("POST", "/auth/logout", 200, { token })
    assert.match(result.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/)
    assert.equal(revoked.get(token).getTime(), jwt.verify(token, process.env.JWT_SECRET).exp * 1000)
    assert(blacklist.schema.indexes().some(([keys, opts]) => keys.expiresAt === 1 && opts.expireAfterSeconds === 0))
    await request("GET", "/auth/get-me", 401, { token })
    for (const invalid of [undefined, "invalid", tokenFor(alice, -1)]) {
        await request("GET", "/auth/get-me", 401, { token: invalid })
        await request("POST", "/auth/logout", 200, { token: invalid })
    }
    assert.equal(revoked.size, 1)
})
