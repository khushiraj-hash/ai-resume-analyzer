export default function ReportSummary({ score, gaps = [] }) {
    const feedback = score >= 80 ? "Strong match" :
        score >= 60 ? "Moderate match" : "Room for improvement"

    return (
        <aside className="interview-sidebar" aria-label="Report summary">
            <h2>Match Score</h2>
            {Number.isFinite(score) ? (
                <>
                    <strong className="score-value">{score}%</strong>
                    <meter aria-label="Match score" min="0" max="100" value={score} />
                    <p className="score-label">{feedback}</p>
                    <details className="score-help">
                        <summary>About this score</summary>
                        <p>AI estimates the fit between your profile and the job description. This score does not predict a hiring decision.</p>
                    </details>
                </>
            ) : <p>Score unavailable.</p>}
            <h2 className="gap-heading">Skill Gaps</h2>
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
