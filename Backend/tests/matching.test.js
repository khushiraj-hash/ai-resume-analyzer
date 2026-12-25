const { test } = require("node:test")
const assert = require("node:assert/strict")
const skills = require("../src/data/skills")
const { extractSkills, calculateSkillCoverage } = require("../src/services/matching.service")

test("every canonical skill and its aliases resolve to one name", () => {
    for (const [skill, spellings] of Object.entries(skills)) {
        for (const spelling of [skill, ...spellings]) {
            assert.deepEqual(extractSkills(spelling.toUpperCase()), [skill], spelling)
        }
    }
})

test("keeps C, C++, C# and Java distinct from other languages", () => {
    assert.deepEqual(extractSkills("(C++), C#; JavaScript."), ["C++", "C#", "JavaScript"])
    assert.deepEqual(extractSkills("C/C++17, C#12, Java and JS"), ["C", "C++", "C#", "Java", "JavaScript"])
    assert.deepEqual(extractSkills("JavaScript / JAVA SCRIPT, CPP, C Sharp"), ["JavaScript", "C++", "C#"])
})

test("ignores embedded fragments, malformed punctuation and unrelated library suffixes", () => {
    assert.deepEqual(extractSkills("JavaBeans JSX JavaScriptCore TypeScriptX NoSQL MySQLite"), [])
    assert.deepEqual(extractSkills("abcC++ C+++ C## C#tools C++x x_java java_2 Chart.js"), [])
    assert.deepEqual(extractSkills("éJava Java界 ReactXjs NodeXjs"), [])
})

test("matches longest names first and normalizes whitespace and full-width punctuation", () => {
    assert.deepEqual(extractSkills("React\n Native, Spring\tBoot, C＋＋, C＃"), ["React Native", "Spring Boot", "C++", "C#"])
    assert.deepEqual(extractSkills("React.js, REACTJS, react, Node.JS, Mongo DB, Mongo"), ["React", "Node.js", "MongoDB"])
})

test("counts only unique job skills, in job order, across both profile sources", () => {
    const input = {
        jobDescription: "React.js, JS, Node.js, Docker, JavaScript",
        resume: "ReactJS, React, JavaScript, SQL",
        selfDescription: "NODEJS, JS"
    }
    const result = calculateSkillCoverage(input)
    assert.deepEqual(result, {
        label: "Recognized skill coverage",
        coveragePercent: 75,
        jobSkills: ["React", "JavaScript", "Node.js", "Docker"],
        matchedSkills: ["React", "JavaScript", "Node.js"],
        missingSkills: ["Docker"]
    })
    assert.deepEqual(calculateSkillCoverage(input), result)
})

test("no recognized job skills gives null, distinct from zero matches", () => {
    for (const jobDescription of ["", "  ", "Strong communication and teamwork"]) {
        const result = calculateSkillCoverage({ jobDescription, resume: "Python" })
        assert.equal(result.coveragePercent, null)
        assert.deepEqual(result.jobSkills, [])
        assert.deepEqual(result.matchedSkills, [])
        assert.deepEqual(result.missingSkills, [])
    }
    const result = calculateSkillCoverage({ jobDescription: "Java, C", resume: "JavaScript, C++, C#" })
    assert.equal(result.coveragePercent, 0)
    assert.deepEqual(result.missingSkills, ["Java", "C"])
})

test("rounds percentages and supports either profile source independently", () => {
    const jobDescription = "C#, Java and Docker"
    assert.equal(calculateSkillCoverage({ jobDescription, selfDescription: "CSharp Java" }).coveragePercent, 67)
    assert.equal(calculateSkillCoverage({ jobDescription, resume: jobDescription }).coveragePercent, 100)
    assert.equal(calculateSkillCoverage({ jobDescription }).coveragePercent, 0)
})

test("rejects non-string fields instead of silently scoring them", () => {
    for (const input of [{}, { jobDescription: 42 }, { jobDescription: "JS", resume: null },
        { jobDescription: "JS", selfDescription: ["JS"] }]) {
        assert.throws(() => calculateSkillCoverage(input), TypeError)
    }
})
