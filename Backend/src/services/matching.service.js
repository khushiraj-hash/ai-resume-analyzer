const skills = require("../data/skills")

function normalize(text) {
    if (typeof text !== "string") throw new TypeError("Expected skill input to be a string")
    return text.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ")
}

// Compile once, using only trusted dictionary entries as literal search terms.
const aliases = new Map()
for (const [skill, spellings] of Object.entries(skills)) {
    for (const spelling of [skill, ...spellings]) {
        const key = normalize(spelling)
        if (aliases.has(key)) throw new Error("Duplicate skill alias: " + key)
        aliases.set(key, skill)
    }
}

// Match "React Native" before "React". Escape punctuation such as + and .
const alternatives = [...aliases.keys()]
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^$()|[\]\\]/g, "\\$&"))
    .join("|")

// Word boundaries alone fail after C++ and C#. Also avoid reading the
// suffix of an unknown library like Chart.js as a standalone JS mention.
const boundary = String.raw`[\p{L}\p{M}\p{N}_+#]`
const pattern = new RegExp(
    `(?<!${boundary})(?<![\\p{L}\\p{N}]\\.)(${alternatives})(?!${boundary})`, "gu"
)

function extractSkills(text) {
    const found = new Set()
    for (const [term] of normalize(text).matchAll(pattern)) {
        found.add(aliases.get(term))
    }
    return [...found]
}

// Measures explicit mentions only. No inference about proficiency or hiring odds.
function calculateSkillCoverage({ jobDescription, resume = "", selfDescription = "" }) {
    const jobSkills = extractSkills(jobDescription)
    const profile = new Set([...extractSkills(resume), ...extractSkills(selfDescription)])
    const matchedSkills = jobSkills.filter(skill => profile.has(skill))
    const missingSkills = jobSkills.filter(skill => !profile.has(skill))

    return {
        label: "Recognized skill coverage",
        coveragePercent: jobSkills.length
            ? Math.round(100 * matchedSkills.length / jobSkills.length)
            : null,
        jobSkills,
        matchedSkills,
        missingSkills
    }
}

module.exports = { extractSkills, calculateSkillCoverage }
