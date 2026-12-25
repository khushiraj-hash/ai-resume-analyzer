function SkillBreakdown({ breakdown }) {
    const { jobSkills, matchedSkills, missingSkills } = breakdown

    return (
        <>
            <p>{matchedSkills.length} of {jobSkills.length} recognized job {jobSkills.length === 1 ? "skill" : "skills"} found in your profile.</p>
            <dl className="skill-breakdown">
                <dt className="matched">Matched skills</dt>
                <dd>{matchedSkills.join(", ") || "No matches found."}</dd>
                <dt className="missing">Missing skills</dt>
                <dd>{missingSkills.join(", ") || "All recognized skills matched."}</dd>
            </dl>
        </>
    )
}

export default function ReportSummary({ score, scoreType, breakdown, gaps = [] }) {
    const isCoverage = scoreType === "skill-coverage"
    const heading = isCoverage ? "Recognized skill coverage" : "Match Score"
    const feedback = score >= 80 ? "Strong match" :
        score >= 60 ? "Moderate match" : "Room for improvement"

    return (
        <aside className="interview-sidebar" aria-label="Report summary">
            <h2>{heading}</h2>
            {Number.isFinite(score) ? (
                <>
                    <strong className="score-value">{score}%</strong>
                    <meter aria-label={heading} min="0" max="100" value={score} />
                    {isCoverage && breakdown?.jobSkills?.length > 0 && (
                        <SkillBreakdown breakdown={breakdown} />
                    )}
                    {!isCoverage && <p className="score-label">{feedback}</p>}
                    <details className="score-help">
                        <summary>About this score</summary>
                        <p>{isCoverage
                            ? "The percentage of recognized job skills mentioned in your resume or self-description. It measures mentions only, without assessing proficiency or hiring chances."
                            : "AI estimates the fit between your profile and the job description. This score does not predict a hiring decision."}</p>
                    </details>
                </>
            ) : <p>{isCoverage ? "No recognized skills in this job description." : "Score unavailable."}</p>}
            <h2 className="gap-heading">{isCoverage ? "AI skill gaps" : "Skill Gaps"}</h2>
            {isCoverage && gaps.length > 0 && <p>AI feedback is separate from your coverage calculation.</p>}
            {gaps.length ? (
                <ul>
                    {gaps.map(({ skill, severity }, index) => (
                        <li key={index}>
                            <span>{skill}</span>
                            <span className={`severity severity--${severity}`}>{severity}</span>
                        </li>
                    ))}
                </ul>
            ) : <p>No skill gaps listed.</p>}
        </aside>
    )
}
