
import { useState, useRef, useLayoutEffect } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { rateLimitMessage } from '../../../services/api'
import { Link, useNavigate } from 'react-router'

const Home = () => {

    const {
        loading, loadError, retry, generating, generateReport, reports,
        page, changePage, totalPages, deleting, deleteError, clearDeleteError, removeReport
    } = useInterview()
    const [selectedReport, setSelectedReport] = useState(null)
    // A pending generation can finish after the user leaves or logs out.
    const mounted = useRef(false)
    useLayoutEffect(() => {
        mounted.current = true
        return () => { mounted.current = false }
    }, [])

    const deleteDialog = useRef(null)

    const confirmDelete = async () => {
        if (selectedReport && await removeReport(selectedReport._id)) {
            deleteDialog.current?.close()
        }
    }

    const [jobDescription, setJobDescription] = useState("")
    const [selfDescription, setSelfDescription] = useState("")
    const [resumeFile, setResumeFile] = useState(null)
    const [uploadError, setUploadError] = useState("")

    const resumeInputRef = useRef(null)
    const navigate = useNavigate()

    // Handle resume selection
    const handleResumeChange = (e) => {
        const file = e.target.files[0]

        if (!file) return

        let message = ""
        if (!file.name.toLowerCase().endsWith(".pdf") || file.type !== "application/pdf") {
            message = "Please upload a PDF resume."
        } else if (!file.size) {
            message = "This PDF is empty. Choose another file."
        } else if (file.size > 3 * 1024 * 1024) {
            message = "Resume must be 3 MB or smaller."
        }

        if (message) {
            setUploadError(message)
            setResumeFile(null)
            e.target.value = ""
            return
        }

        setResumeFile(file)
        setUploadError("")
    }

    // Generate interview report
    const handleGenerateReport = async () => {

        if (!jobDescription.trim()) {
            alert("Please enter a job description.")
            return
        }

        if (!resumeFile && !selfDescription.trim()) {
            alert("Please upload a resume or provide a self-description.")
            return
        }

        setUploadError("")
        try {
            const data = await generateReport({
                jobDescription,
                selfDescription,
                resumeFile
            })

            if (mounted.current && data?._id) {
                navigate(`/interview/${data._id}`)
            }

        } catch (error) {
            if (!mounted.current) return
            const response = error.response
            if (response?.status === 429) {
                setUploadError(rateLimitMessage(response))
            } else if ([400, 413, 415, 422].includes(response?.status) && response.data?.message) {
                setUploadError(response.data.message)
            } else {
                alert("Could not generate your interview strategy. Please try again.")
            }
        }
    }

    if (generating) {
        return (
            <main className='loading-screen'>
                <h1>Loading your interview plan...</h1>
            </main>
        )
    }

    return (
        <div className='home-page'>

            {/* Page Header */}
            <header className='page-header'>
                <h1>
                    Create Your Custom <span className='highlight'>Interview Plan</span>
                </h1>

                <p>
                    Let our AI analyze the job requirements and your unique profile
                    to build a winning strategy.
                </p>
            </header>

            {/* Main Card */}
            <div className='interview-card'>

                <div className='interview-card__body'>

                    {/* Left Panel - Job Description */}
                    <div className='panel panel--left'>

                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                                </svg>
                            </span>

                            <h2>Target Job Description</h2>
                            <span className='badge badge--required'>Required</span>
                        </div>

                        <textarea
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            className='panel__textarea'
                            placeholder={`Paste the full job description here...\ne.g. 'Software Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                            maxLength={5000}
                        />

                        <div className='char-counter'>
                            {jobDescription.length} / 5000 chars
                        </div>

                    </div>

                    {/* Vertical Divider */}
                    <div className='panel-divider' />

                    {/* Right Panel - Profile */}
                    <div className='panel panel--right'>

                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </span>

                            <h2>Your Profile</h2>
                        </div>

                        {/* Upload Resume */}
                        <div className='upload-section'>

                            <label className='section-label'>
                                Upload Resume
                                <span className='badge badge--best'>Best Results</span>
                            </label>

                            <label className='dropzone' htmlFor='resume'>

                                <span className='dropzone__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="16 16 12 12 8 16" />
                                        <line x1="12" y1="12" x2="12" y2="21" />
                                        <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                                    </svg>
                                </span>

                                <p className='dropzone__title'>
                                    Click to upload or drag &amp; drop
                                </p>

                                <p className='dropzone__subtitle'>
                                    PDF only (max 3 MB)
                                </p>

                                <input
                                    ref={resumeInputRef}
                                    type='file'
                                    id='resume'
                                    name='resume'
                                    accept='.pdf,application/pdf'
                                    onChange={handleResumeChange}
                                />

                            </label>

                            {/* Selected File */}
                            {resumeFile && (
                                <div className='upload-success'>
                                    <span>✓</span>
                                    <span>{resumeFile.name}</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setResumeFile(null)
                                            setUploadError("")
                                            if (resumeInputRef.current) {
                                                resumeInputRef.current.value = ""
                                            }
                                        }}
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}

                            {/* Upload Error */}
                            {uploadError && (
                                <p className='upload-error' role='alert'>
                                    {uploadError}
                                </p>
                            )}

                        </div>

                        {/* OR Divider */}
                        <div className='or-divider'>
                            <span>OR</span>
                        </div>

                        {/* Quick Self-Description */}
                        <div className='self-description'>

                            <label className='section-label' htmlFor='selfDescription'>
                                Quick Self-Description
                            </label>

                            <textarea
                                value={selfDescription}
                                onChange={(e) => setSelfDescription(e.target.value)}
                                id='selfDescription'
                                name='selfDescription'
                                className='panel__textarea panel__textarea--short'
                                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                            />

                        </div>

                        {/* Info Box */}
                        <div className='info-box'>

                            <span className='info-box__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" strokeWidth="2" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" strokeWidth="2" />
                                </svg>
                            </span>

                            <p>
                                Either a <strong>Resume</strong> or a
                                <strong> Self Description</strong> is required
                                to generate a personalized plan.
                            </p>

                        </div>

                    </div>

                </div>

                {/* Card Footer */}
                <div className='interview-card__footer'>

                    <span className='footer-info'>
                        AI-Powered Strategy Generation &bull; Approx 30s
                    </span>

                    <button
                        onClick={handleGenerateReport}
                        className='button primary-button generate-btn'
                        disabled={generating}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
                        </svg>

                        Generate My Interview Strategy
                    </button>

                </div>

            </div>

            <section id="reports" tabIndex={-1} aria-label="My reports">
                {loading ? (
                    <p role="status">Loading recent plans...</p>
                ) : loadError ? (
                    <section className="recent-reports history-feedback">
                        <p role="alert">{loadError}</p>
                        <button className="button primary-button" onClick={retry}>Retry history</button>
                    </section>
                ) : reports.length === 0 ? (
                    <p role="status">Your first interview plan will appear here.</p>
                ) : (
                    <section className='recent-reports'>

                        <h2>My Recent Interview Plans</h2>

                        <ul className='reports-list'>

                            {reports.map(report => (
                                <li key={report._id} className='report-item'>
                                    <Link className="report-link" to={`/interview/${report._id}`}>
                                        <h3>{report.title || 'Untitled Position'}</h3>
                                        <p className='report-meta'>
                                            Generated on {new Date(report.createdAt).toLocaleDateString()}
                                        </p>
                                        <p className={`report-score ${report.matchScore >= 80 ? 'score--high' : report.matchScore >= 60 ? 'score--mid' : 'score--low'}`}>
                                            Match Score: {report.matchScore}%
                                        </p>
                                    </Link>
                                    <button type="button" className="delete-report"
                                        aria-label={`Delete ${report.title || "interview report"}`}
                                        onClick={() => {
                                            clearDeleteError()
                                            setSelectedReport(report)
                                            deleteDialog.current.showModal()
                                        }}>
                                        Delete
                                    </button>
                                </li>
                            ))}

                        </ul>
                        {totalPages > 1 && (
                            <nav className="history-pages" aria-label="Report history pages">
                                <button disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
                                <span aria-live="polite">Page {page} of {totalPages}</span>
                                <button disabled={page === totalPages} onClick={() => changePage(page + 1)}>Next</button>
                            </nav>
                        )}

                    </section>
                )}
            </section>

            <dialog ref={deleteDialog} className="delete-dialog" aria-labelledby="delete-title"
                aria-describedby="delete-description" onClose={() => setSelectedReport(null)}
                onCancel={event => { if (deleting) event.preventDefault() }}>
                <h2 id="delete-title">Delete interview report?</h2>
                <p id="delete-description">Permanently delete <strong>{selectedReport?.title || "Untitled Position"}</strong>? This cannot be undone.</p>
                {deleteError && <p role="alert">{deleteError}</p>}
                <div>
                    <button disabled={deleting} onClick={() => deleteDialog.current.close()}>Cancel</button>
                    <button className="confirm-delete" disabled={deleting} onClick={confirmDelete}>
                        {deleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </dialog>

            {/* Page Footer */}
            <footer className='page-footer'>
                <a href='#'>Privacy Policy</a>
                <a href='#'>Terms of Service</a>
                <a href='#'>Help Center</a>
            </footer>

        </div>
    )
}

export default Home
