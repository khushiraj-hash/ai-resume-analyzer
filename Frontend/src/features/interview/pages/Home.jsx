import { usePageTitle } from "../../../hooks/usePageTitle"
import { useState, useRef, useLayoutEffect } from 'react'
import { useNavigate } from 'react-router'
import { rateLimitMessage } from '../../../services/api'
import { useInterview } from '../hooks/useInterview'
import ResumeUpload from '../components/ResumeUpload'
import ReportHistory from '../components/ReportHistory'
import '../style/home.scss'

export default function Home() {
    usePageTitle("Dashboard \u2014 Rolefold")
    const interview = useInterview()
    const { generating, generateReport } = interview
    const [jobDescription, setJobDescription] = useState("")
    const [selfDescription, setSelfDescription] = useState("")
    const [resumeFile, setResumeFile] = useState(null)
    const [submitted, setSubmitted] = useState(false)
    const [error, setError] = useState("")
    const pending = useRef(false)
    const navigate = useNavigate()

    // A pending generation can finish after the user leaves or logs out.
    const mounted = useRef(false)
    useLayoutEffect(() => {
        mounted.current = true
        return () => { mounted.current = false }
    }, [])

    const missingJob = !jobDescription.trim()
    const missingProfile = !resumeFile && !selfDescription.trim()

    async function handleGenerateReport(event) {
        event.preventDefault()
        if (pending.current) return
        setSubmitted(true)
        setError("")
        if (missingJob || missingProfile) {
            event.currentTarget.elements[missingJob ? "jobDescription" : "resume"].focus()
            return
        }

        pending.current = true
        try {
            const data = await generateReport({ jobDescription, selfDescription, resumeFile })
            if (!data?._id) throw new Error("Missing report")
            if (mounted.current) navigate(`/interview/${data._id}`)
        } catch (err) {
            if (!mounted.current) return
            const response = err.response
            if (response?.status === 429) {
                setError(rateLimitMessage(response))
            } else if (response?.status === 504) {
                setError("Report generation timed out. Please try again.")
            } else if ([400, 413, 415, 422].includes(response?.status) && response.data?.message) {
                setError(response.data.message)
            } else {
                setError("Could not generate your interview strategy. Please try again.")
            }
        } finally {
            pending.current = false
        }
    }

    if (import.meta.env.PROD) {
        return (
            <main id="main-content" tabIndex={-1} className="home-page">
                <header className="page-header">
                    <h1>Your reports</h1>
                    <p>Resume uploads and AI generation are off in this demo. <a className="highlight" href="/#sample">Explore a fictional report</a></p>
                </header>
                <ReportHistory interview={interview} />
            </main>
        )
    }

    return (
        <main id="main-content" tabIndex={-1} className="home-page">
            <header className="page-header">
                <h1>What <span>role</span> are you going for?</h1>
                <p>Paste a job description, then upload your resume or describe your experience.</p>
            </header>

            <form className="interview-card" onSubmit={handleGenerateReport}>
                <fieldset disabled={generating} className="interview-card__body">
                    <div className="panel">
                        <label htmlFor="jobDescription">Job description</label>
                        <textarea id="jobDescription" name="jobDescription" value={jobDescription}
                            onChange={e => setJobDescription(e.target.value)}
                            aria-required="true" aria-invalid={submitted && missingJob}
                            aria-describedby={submitted && missingJob ? "job-error" : "counter"}
                            placeholder="Paste the job description here…" maxLength={5000} />
                        <div className="job-feedback">
                            {submitted && missingJob && <p id="job-error" role="alert">Please enter a job description.</p>}
                            <span id="counter">{jobDescription.length} / 5000</span>
                        </div>
                    </div>

                    <div className="panel">
                        <h2>Your profile</h2>
                        <ResumeUpload file={resumeFile} disabled={generating} missing={submitted && missingProfile}
                            onSelect={file => { setResumeFile(file); setError("") }} />
                        <div className="or-divider">or</div>
                        <textarea id="selfDescription" aria-label="Describe your skills and experience"
                            value={selfDescription} onChange={e => setSelfDescription(e.target.value)} maxLength={5000}
                            aria-invalid={submitted && missingProfile}
                            aria-describedby={submitted && missingProfile ? "profile-error profile-count" : "profile-count"}
                            placeholder="Describe your skills and experience…" />
                        <div className="job-feedback"><span id="profile-count">{selfDescription.length} / 5000</span></div>
                        {submitted && missingProfile && (
                            <p id="profile-error" role="alert">Please upload a resume or provide a self-description.</p>
                        )}
                    </div>
                </fieldset>
                {error && <p className="generation-error" role="alert">{error}</p>}
                <footer className="interview-card__footer">
                    <span role="status">
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />
                        </svg>
                        {generating ? "Building your interview plan…" : "Usually takes 30s"}
                    </span>
                    <button type="submit" className="button primary-button generate-btn" disabled={generating}>
                        {generating ? "Generating…" : "Build my interview plan ↗"}
                    </button>
                </footer>
            </form>
            <ReportHistory interview={interview} />
        </main>
    )
}
