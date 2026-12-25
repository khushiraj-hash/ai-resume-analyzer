const { test } = require("node:test")
const assert = require("node:assert/strict")
const { request, reports, alice, bob, tokenFor, generateContent, profile, aiReport } = require("./helpers/testSetup")

test("self-description alone generates and saves a normalized report for the caller", async t => {
    generateContent.mock.mockImplementationOnce(async () => ({ text: JSON.stringify(aiReport) }))
    t.mock.method(reports, "create", async data => data)
    const { data } = await request("POST", "/interview/", 201, { token: tokenFor(alice), body: profile })
    assert.equal(data.interviewReport.user, alice)
    assert.equal(data.interviewReport.resume, "")
    assert.equal(data.interviewReport.title, aiReport.job_title)
    assert.equal(data.interviewReport.matchScore, 100)
    assert.equal(data.interviewReport.scoreType, "skill-coverage")
    assert.doesNotMatch(JSON.stringify(generateContent.mock.calls[0].arguments), /match_score/)
    assert.deepEqual(data.interviewReport.skillGaps, [])
})

test("coverage ignores submitted and AI scores and distinguishes zero from unavailable", async t => {
    t.mock.method(reports, "create", async data => {
        const report = new reports(data)
        await report.validate()
        return reports.hydrate(report.toObject())
    })
    for (const [jobDescription, expected] of [
        ["ReactJS, Java, C++, JavaScript, JS", 50],
        ["Java", 0],
        ["Friendly teammate", null]
    ]) {
        generateContent.mock.mockImplementationOnce(async () => ({
            text: JSON.stringify({ ...aiReport, match_score: 99 })
        }))
        const body = {
            jobDescription, selfDescription: "React.js, JavaScript", matchScore: 88,
            skillBreakdown: { matchedSkills: ["Fake"] }
        }
        const { data } = await request("POST", "/interview/", 201, { token: tokenFor(bob), body })
        assert.equal(data.interviewReport.matchScore, expected)
        assert.equal(data.interviewReport.scoreType, "skill-coverage")
        const breakdown = data.interviewReport.skillBreakdown
        if (expected === 50) {
            assert.deepEqual(breakdown, {
                jobSkills: ["React", "Java", "C++", "JavaScript"],
                matchedSkills: ["React", "JavaScript"],
                missingSkills: ["Java", "C++"]
            })
        } else {
            const skills = expected === 0 ? ["Java"] : []
            assert.deepEqual(breakdown, { jobSkills: skills, matchedSkills: [], missingSkills: skills })
        }
    }
})

test("older reports keep their original score without an invented breakdown", () => {
    for (const scoreType of [undefined, "skill-coverage"]) {
        const report = reports.hydrate({ matchScore: 80, scoreType }).toObject()
        assert.equal(report.matchScore, 80)
        assert.equal(report.skillBreakdown, undefined)
    }
})

test("incomplete inputs stop before Gemini", async () => {
    for (const body of [{ jobDescription: "role" }, { ...profile, jobDescription: " " },
        { ...profile, jobDescription: "x".repeat(5001) }, { ...profile, selfDescription: [] }]) {
        await request("POST", "/interview/", 400, { token: tokenFor(alice), body })
    }
    assert.equal(generateContent.mock.callCount(), 0)
})

test("invalid AI output is neither persisted nor exposed in responses or logs", async t => {
    const save = t.mock.method(reports, "create", async () => null)
    const logs = []
    for (const level of ["log", "error", "warn"]) {
        t.mock.method(console, level, (...args) => logs.push(args.join(" ")))
    }
    for (const text of ["", "PRIVATE_FIXTURE", '{"job_title":"PRIVATE_FIXTURE"}']) {
        generateContent.mock.mockImplementationOnce(async () => ({ text }))
        const { data } = await request("POST", "/interview/", 500, { token: tokenFor(alice), body: profile })
        assert.deepEqual(data, { message: "Something went wrong. Please try again." })
    }
    assert.equal(save.mock.callCount(), 0)
    assert(!logs.join(" ").includes("PRIVATE_FIXTURE"))
})
