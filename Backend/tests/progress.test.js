const { test } = require("node:test")
const assert = require("node:assert/strict")
const { request, reports, alice, bob, tokenFor, reportId } = require("./helpers/testSetup")

const path = "/interview/report/" + reportId
const dayId = "2".repeat(24)
const task = { dayId, taskIndex: 1, completed: true }
const token = tokenFor(alice)
const patch = (body, status, user = alice) =>
    request("PATCH", path + "/progress", status, { body, token: tokenFor(user) })

test("progress rejects unauthenticated and malformed requests before writing", async t => {
    const write = t.mock.method(reports, "updateOne", async () => ({ matchedCount: 1 }))
    await request("PATCH", path + "/progress", 401, { body: task })
    await request("PATCH", "/interview/report/bad/progress", 400, { token, body: task })
    for (const invalid of [{ dayId: "bad" }, { dayId: {} }, { taskIndex: -1 }, { taskIndex: 0.5 },
        { taskIndex: "1" }, { taskIndex: null }, { completed: "false" }, { completed: undefined }]) {
        await patch({ ...task, ...invalid }, 400)
    }
    assert.equal(write.mock.callCount(), 0)
})

test("an older report starts empty, saves distinct tasks and supports retries and undo", async t => {
    const day = { _id: dayId, day: 1, focus: "Practice", tasks: ["Read", "Read"] }
    const report = { _id: reportId, user: alice, preparationPlan: [day] }
    t.mock.method(reports.collection, "findOne", async () => structuredClone(report))
    const read = async () => {
        const { data } = await request("GET", path, 200, { token })
        return data.interviewReport.preparationPlan[0].completedTasks
    }
    // Inspect the actual query after Mongoose casts IDs and update values.
    t.mock.method(reports.collection, "updateOne", async (filter, update) => {
        assert.equal(String(filter._id), reportId)
        assert.equal(String(filter.user), alice)
        const match = filter.preparationPlan.$elemMatch
        assert.equal(String(match._id), dayId)
        const key = "preparationPlan.$.completedTasks"
        const index = (update.$addToSet ?? update.$pull)[key]
        assert.deepEqual(match["tasks." + index], { $exists: true })
        const saved = new Set(day.completedTasks)
        const size = saved.size
        if (update.$addToSet) saved.add(index)
        else saved.delete(index)
        day.completedTasks = [...saved]
        return { matchedCount: 1, modifiedCount: Number(size !== saved.size) }
    })
    assert.deepEqual(await read(), [])
    await patch(task, 204)
    await patch(task, 204)
    await patch({ ...task, taskIndex: 0 }, 204)
    assert.deepEqual(await read(), [1, 0])
    await patch({ ...task, completed: false }, 204)
    await patch({ ...task, completed: false }, 204)
    assert.deepEqual(await read(), [0])
})

test("ownership, day and task bounds are enforced together and failures look identical", async t => {
    const filters = []
    t.mock.method(reports, "updateOne", async filter => {
        filters.push(filter)
        return { matchedCount: 0 }
    })
    for (const [user, body] of [[bob, { ...task, user: alice }], [alice, { ...task, dayId: reportId }],
        [alice, { ...task, taskIndex: 99 }]]) {
        const { data } = await patch(body, 404, user)
        assert.deepEqual(data, { message: "Roadmap task not found." })
        assert.deepEqual(filters.at(-1), {
            _id: reportId, user,
            preparationPlan: { $elemMatch: { _id: body.dayId, ["tasks." + body.taskIndex]: { $exists: true } } }
        })
    }
})
