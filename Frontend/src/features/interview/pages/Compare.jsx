import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { compareReports, getResumeReports } from "../services/interview.api"
import "../style/compare.scss"

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" })

function Results({ result }) {
    const { previous, current } = result
    if (current.coveragePercent === null) return <p role="status">No recognized skills in this job description. Try another description.</p>
    const change = current.matchedSkills.length - previous.matchedSkills.length

    return (
        <section className="comparison-results" aria-label="Comparison results" aria-live="polite">
            <header>
                <h2>Recognized skill coverage</h2>
                <strong className={change > 0 ? "gain" : change < 0 ? "loss" : ""}>
                    {change === 0 ? "No change in coverage" : (
                        <>{Math.abs(change)} {change > 0 ? "additional" : "fewer"} {Math.abs(change) === 1 ? "skill" : "skills"} matched</>
                    )}
                </strong>
            </header>
            <div className="coverage-pair">
                {[previous, current].map((score, index) => {
                    const label = index === 0 ? "Previous resume" : "Current resume"
                    return (
                        <div key={label}>
                            <p>{label}</p>
                            <strong>{score.coveragePercent}%</strong>
                            <meter aria-label={label} min="0" max="100" value={score.coveragePercent} />
                            <p>{score.matchedSkills.length} of {score.jobSkills.length} {score.jobSkills.length === 1 ? "skill" : "skills"} matched</p>
                            {score.matchedSkills.length > 0 && (
                                <details>
                                    <summary aria-label={label + " matched skills"}>
                                        <span>View</span><span>Hide</span> matched skills
                                    </summary>
                                    <p>{score.matchedSkills.join(", ")}</p>
                                </details>
                            )}
                        </div>
                    )
                })}
            </div>
            <h2>What changed</h2>
            <dl>
                <div><dt className="gain">+ Newly matched</dt><dd>{result.newlyMatched.join(", ") || "None"}</dd></div>
                <div><dt className="loss">− No longer matched</dt><dd>{result.noLongerMatched.join(", ") || "None"}</dd></div>
                <div><dt className="missing">○ Still missing</dt><dd>{result.stillMissing.join(", ") || "None"}</dd></div>
            </dl>
        </section>
    )
}

export default function Compare() {
    const [reports, setReports] = useState([])
    const [page, setPage] = useState(1)
    const [more, setMore] = useState(false)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [retry, setRetry] = useState(0)
    const [selection, setSelection] = useState({ previousReportId: "", currentReportId: "", target: "current" })
    const [custom, setCustom] = useState("")
    const [resume, setResume] = useState(null)
    const uploading = selection.currentReportId === "upload"
    const targetId = selection.target === "previous" ? selection.previousReportId : selection.currentReportId
    const description = reports.find(report => report._id === targetId)?.jobDescription
    const [result, setResult] = useState(null)
    const [error, setError] = useState("")
    const [busy, setBusy] = useState(false)
    const pending = useRef(null)

    useEffect(() => () => pending.current?.abort(), [])
    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        getResumeReports(page, signal).then(({ interviewReports, pagination }) => {
            if (signal.aborted) return
            setReports(old => [...new Map([...old, ...interviewReports].map(r => [r._id, r])).values()])
            setMore(page < pagination.totalPages)
            if (page === 1 && interviewReports.length) {
                const [latest, older] = interviewReports
                setSelection({
                    previousReportId: (older ?? latest)._id,
                    currentReportId: older ? latest._id : "upload",
                    target: older ? "current" : "previous"
                })
            }
        }).catch(() => {
            if (!signal.aborted) setLoadError(true)
        }).finally(() => {
            if (!signal.aborted) setLoading(false)
        })
        return () => controller.abort()
    }, [page, retry])

    function loadReports() {
        setLoading(true)
        if (loadError) {
            setLoadError(false)
            setRetry(retry + 1)
        } else {
            setPage(page + 1)
        }
    }

    function choose({ target: { name, value, files } }) {
        setResult(null)
        setError("")
        if (name === "resume") return setResume(files[0] ?? null)
        if (name === "custom") return setCustom(value)
        const next = { ...selection, [name]: value }
        if (name === "currentReportId") {
            setResume(null)
            if (value === "upload" && next.target === "current") next.target = "previous"
        }
        // Selecting the opposite version swaps the pair, even with only two reports.
        if (next.previousReportId === next.currentReportId) {
            next.previousReportId = selection.currentReportId
            next.currentReportId = selection.previousReportId
        }
        setSelection(next)
    }

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        if (uploading && (!resume || !/\.pdf$/i.test(resume.name) || !resume.size || resume.size > 3 * 1024 * 1024)) {
            return setError("Choose a non-empty PDF of up to 3 MB.")
        }
        if (selection.target === "custom" && !custom.trim()) return setError("Enter a job description.")
        pending.current = new AbortController()
        setBusy(true)
        setResult(null)
        setError("")
        try {
            setResult(await compareReports({
                ...selection, jobDescription: custom, resume: uploading ? resume : null
            }, pending.current.signal))
        } catch (err) {
            setError([400, 404, 413, 415, 422, 429].includes(err.response?.status) && err.response.data?.message
                ? err.response.data.message
                : "Could not compare resumes. Please try again.")
        } finally {
            setBusy(false)
        }
    }

    const options = (excludeId) => reports.map((report, index) => report._id !== excludeId && (
        <option key={report._id} value={report._id}>
            {index + 1}. {report.title} · {date.format(new Date(report.createdAt))}
        </option>
    ))
    return (
        <main className="compare-page" id="main-content">
            <Link to="/dashboard#reports">← Back to My Reports</Link>
            <h1>Compare resumes</h1>
            <p>Compare both resumes against the same job description.</p>
            {reports.length >= (import.meta.env.PROD ? 2 : 1) && (
                <form onSubmit={submit}>
                    <fieldset disabled={busy}>
                        <label>Previous resume<select name="previousReportId" value={selection.previousReportId} onChange={choose}>{options()}</select></label>
                        <label>Current resume
                            <select name="currentReportId" value={selection.currentReportId} onChange={choose}>
                                {!import.meta.env.PROD && <option value="upload">Upload a new PDF</option>}
                                {options(uploading ? selection.previousReportId : undefined)}
                            </select>
                        </label>
                        <label>Job description
                            <select name="target" value={selection.target} onChange={choose}>
                                {!uploading && <option value="current">Current report</option>}
                                <option value="previous">Previous report</option>
                                <option value="custom">Custom description</option>
                            </select>
                        </label>
                        {uploading && (
                            <label className="compare-extra">New resume · PDF up to 3 MB
                                <input type="file" name="resume" accept=".pdf,application/pdf" required onChange={choose} />
                                This PDF is used only for this comparison and won’t be saved.
                            </label>
                        )}
                        {selection.target === "custom" ? (
                            <label className="compare-extra">Custom job description
                                <textarea name="custom" rows="6" required maxLength={5000} value={custom} onChange={choose} />
                                {custom.length} / 5,000 characters
                            </label>
                        ) : (
                            <details className="compare-extra">
                                <summary>View job description</summary>
                                <p>{description || "Job description unavailable."}</p>
                            </details>
                        )}
                        <button className="button primary-button">{busy ? "Comparing…" : "Compare"}</button>
                    </fieldset>
                </form>
            )}
            {loading ? <p role="status">Loading resumes…</p> : loadError ? (
                <p role="alert">Could not load resumes. <button onClick={loadReports}>Retry</button></p>
            ) : more ? <button onClick={loadReports}>Load older resumes</button>
                : import.meta.env.PROD ? reports.length < 2 && <p role="status">Comparison requires two saved resume reports.</p>
                : !reports.length && <p role="status">Generate a report with an uploaded resume to start comparing versions.</p>}
            {error && <p role="alert">{error}</p>}
            {result && <Results result={result} />}
            <p className="compare-note">Only resume text is compared. Self-descriptions are excluded.</p>
        </main>
    )
}
