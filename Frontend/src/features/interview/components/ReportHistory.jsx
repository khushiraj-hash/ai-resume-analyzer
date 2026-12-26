import { useRef, useState } from "react"
import { Link } from "react-router"

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })

export default function ReportHistory({ interview }) {
    const { loading, loadError, retry, reports, page, changePage, totalPages,
        deleting, deleteError, clearDeleteError, removeReport } = interview
    const [selectedReport, setSelectedReport] = useState(null)
    const deleteDialog = useRef(null)

    const confirmDelete = async () => {
        if (selectedReport && await removeReport(selectedReport._id)) {
            deleteDialog.current?.close()
        }
    }

    return (
        <section id="reports" tabIndex={-1} aria-labelledby="history-title">
            <div className="history-heading">
                <h2 id="history-title">Recent reports</h2>
                {!loading && !loadError && interview.comparisonEligibility >= (import.meta.env.PROD ? 2 : 1) && (
                    <Link to="/interview/compare">Compare resumes ↗</Link>
                )}
            </div>
            {!import.meta.env.PROD && !loading && !loadError && interview.comparisonEligibility === 1 && (
                <p className="comparison-hint">Choose Compare resumes to try a new PDF without generating another report.</p>
            )}
            {loading ? (
                <p role="status">Loading recent plans...</p>
            ) : loadError ? (
                <div className="history-feedback">
                    <p role="alert">{loadError}</p>
                    <button className="button primary-button" onClick={retry}>Retry history</button>
                </div>
            ) : reports.length === 0 ? (
                <p role="status">{import.meta.env.PROD ? "No saved reports." : "Your first interview plan will appear here."}</p>
            ) : (
                <>
                    <ul className="reports-list">
                        {reports.map(report => (
                            <li key={report._id} className="report-item">
                                <Link className="report-link" to={`/interview/${report._id}`}>
                                    <h3>{report.title || "Untitled Position"}</h3>
                                    <p>{Number.isFinite(report.matchScore) ? (
                                        <><strong>{report.matchScore}%</strong> {report.scoreType === "skill-coverage" ? "recognized skill coverage" : "match"}</>
                                    ) : "Score unavailable"}</p>
                                    <time dateTime={report.createdAt}>{dateFormat.format(new Date(report.createdAt))}</time>
                                    <span aria-hidden="true">↗</span>
                                </Link>
                                <button className="delete-report"
                                    aria-label={`Delete ${report.title || "interview report"}`}
                                    onClick={() => {
                                        clearDeleteError()
                                        setSelectedReport(report)
                                        deleteDialog.current.showModal()
                                    }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                                        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                                    </svg>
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
                </>
            )}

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
        </section>
    )
}
