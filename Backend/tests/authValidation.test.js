const { test } = require("node:test")
const assert = require("node:assert/strict")
const bcrypt = require("bcryptjs")
const { request, users, alice, tokenFor } = require("./helpers/testSetup")

const account = { username: "  Alex  ", email: " Alex@Example.org ", password: "a".repeat(15) }
const register = (changes, status = 400) => request("POST", "/auth/register", status, { body: { ...account, ...changes } })

test("registration rejects invalid fields before querying and normalizes valid accounts", async t => {
    const lookup = t.mock.method(users, "findOne", async () => null)
    for (const invalid of [{ username: " " }, { email: "invalid" }, { password: "a".repeat(14) },
        { password: "é".repeat(37) }]) await register(invalid)
    assert.equal(lookup.mock.callCount(), 0)
    const save = t.mock.method(users, "create", async data => ({ ...data, _id: alice }))
    await register({ password: "é".repeat(36) }, 201)
    const [data] = save.mock.calls[0].arguments
    assert.equal(data.email, "alex@example.org")
    assert.equal(data.username, "Alex")
    assert(await bcrypt.compare("é".repeat(36), data.password))
})

test("login validates types and keeps exact legacy credentials and unambiguous case variants working", async t => {
    const user = { _id: alice, email: "Alex@example.org", password: await bcrypt.hash("short", 4) }
    const lookup = t.mock.method(users, "findOne", async filter => filter.email === user.email ? user : null)
    const login = (email, password, status) => request("POST", "/auth/login", status, { body: { email, password } })
    for (const email of [[], {}, null, "invalid"]) await login(email, "short", 400)
    await login(user.email, {}, 400)
    assert.equal(lookup.mock.callCount(), 0)
    await login(user.email, "short", 200)
    const matches = [user]
    t.mock.method(users.collection, "find", async (filter, options) => {
        assert.equal(options.limit, 2)
        assert.equal(options.collation.strength, 2)
        return { toArray: async () => matches }
    })
    await login(" alex@example.org ", "short", 200)
    matches.push({ ...user, email: "ALEX@example.org" })
    await login("alex@example.org", "short", 400)
})

test("a session referencing a missing account is cleared", async t => {
    t.mock.method(users, "findById", async () => null)
    const { headers } = await request("GET", "/auth/get-me", 401, { token: tokenFor(alice) })
    assert.match(headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/)
})
