const { calculateSkillCoverage } = require("./matching.service")

function compareResumeVersions({ jobDescription, previousResume, currentResume }) {
    for (const [field, value] of Object.entries({ jobDescription, previousResume, currentResume })) {
        if (typeof value !== "string" || !value.trim()) {
            throw new TypeError(field + " must be non-empty text")
        }
    }

    // Use the same target and only resume text, even if the original reports included self-descriptions.
    const previous = calculateSkillCoverage({ jobDescription, resume: previousResume })
    const current = calculateSkillCoverage({ jobDescription, resume: currentResume })
    const before = new Set(previous.matchedSkills)
    const after = new Set(current.matchedSkills)

    return {
        previous,
        current,
        // Subtract the displayed percentages so the change agrees with both scores.
        changeInPercentagePoints: current.coveragePercent === null
            ? null
            : current.coveragePercent - previous.coveragePercent,
        newlyMatched: current.matchedSkills.filter(skill => !before.has(skill)),
        noLongerMatched: previous.matchedSkills.filter(skill => !after.has(skill)),
        stillMissing: current.missingSkills.filter(skill => !before.has(skill))
    }
}

module.exports = { compareResumeVersions }
