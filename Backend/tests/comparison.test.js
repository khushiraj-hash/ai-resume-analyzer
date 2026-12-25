const { test } = require("node:test")
const assert = require("node:assert/strict")
const { compareResumeVersions } = require("../src/services/comparison.service")

const input = {
    jobDescription: "React, JS, Java, Docker, JavaScript",
    previousResume: "React.js and ReactJS",
    currentResume: "React, JavaScript, Docker, Python"
}

test("compares unique job skills using resume text only", () => {
    const result = compareResumeVersions({ ...input, selfDescription: "Java" })
    assert.equal(result.previous.coveragePercent, 25)
    assert.equal(result.current.coveragePercent, 75)
    assert.equal(result.changeInPercentagePoints, 50)
    assert.deepEqual(result.newlyMatched, ["JavaScript", "Docker"])
    assert.deepEqual(result.noLongerMatched, [])
    assert.deepEqual(result.stillMissing, ["Java"])
})

test("equal percentages can hide a skill swap", () => {
    const result = compareResumeVersions({
        jobDescription: "C++, C#, Java", previousResume: "C++", currentResume: "C#"
    })
    assert.equal(result.changeInPercentagePoints, 0)
    assert.deepEqual(result.newlyMatched, ["C#"])
    assert.deepEqual(result.noLongerMatched, ["C++"])
    assert.deepEqual(result.stillMissing, ["Java"])
})

test("a drop to zero separates lost matches from skills absent in both", () => {
    const result = compareResumeVersions({ ...input, currentResume: "Python" })
    assert.equal(result.current.coveragePercent, 0)
    assert.equal(result.changeInPercentagePoints, -25)
    assert.deepEqual(result.noLongerMatched, ["React"])
    assert.deepEqual(result.stillMissing, ["JavaScript", "Java", "Docker"])
})

test("equivalent aliases at full coverage show no changes", () => {
    const result = compareResumeVersions({ ...input, jobDescription: "React" })
    assert.equal(result.changeInPercentagePoints, 0)
    assert.deepEqual(result.newlyMatched, [])
    assert.deepEqual(result.noLongerMatched, [])
    assert.deepEqual(result.stillMissing, [])
})

test("an unrecognized job has no measurable change", () => {
    const result = compareResumeVersions({ ...input, jobDescription: "Friendly teammate" })
    assert.equal(result.previous.coveragePercent, null)
    assert.equal(result.current.coveragePercent, null)
    assert.equal(result.changeInPercentagePoints, null)
})

test("rejects missing, blank and non-text inputs", () => {
    for (const field of Object.keys(input)) {
        for (const value of [undefined, "  ", null, []]) {
            assert.throws(() => compareResumeVersions({ ...input, [field]: value }), TypeError)
        }
    }
})
