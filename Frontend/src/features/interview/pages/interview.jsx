import { usePageTitle } from "../../../hooks/usePageTitle"
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import QuestionCard from '../QuestionCard'
import ReportSummary from '../components/ReportSummary'
import { useInterview } from '../hooks/useInterview'
import '../style/interview.scss'

const NAV_ITEMS = [
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) },
]

function Questions({ title, items = [] }) {
    const [expanded, setExpanded] = useState([0])
    const allOpen = items.every((_, index) => expanded.includes(index))

    function toggle(index) {
        setExpanded(current => current.includes(index)
            ? current.filter(id => id !== index)
            : [...current, index])
    }

    return (
        <section>
            <div className="content-header">
                <h2>{title}</h2>
                <span>{items.length} {items.length === 1 ? "question" : "questions"}</span>
                {items.length > 1 && (
                    <button type="button" onClick={() => setExpanded(allOpen ? [] : items.map((_, i) => i))}>
                        {allOpen ? "Collapse all" : "Expand all"}
                    </button>
                )}
            </div>
            {!items.length && <p>No questions available for this section.</p>}
            <div className="q-list">
                {items.map((item, index) => (
                    <QuestionCard key={index} item={item} index={index} practice
                        expanded={expanded.includes(index)} onToggle={() => toggle(index)} />
                ))}
            </div>
        </section>
    )
}

function Roadmap({ days = [] }) {
    return (
        <section>
            <div className="content-header">
                <h2>Preparation Road Map</h2>
                {days.length > 0 && <span>{days.length}-day plan</span>}
            </div>
            {!days.length && <p>No preparation plan available.</p>}
            <div className="q-list">
                {days.map((day, index) => (
                    <details className="roadmap-day" key={day.day} open={index === 0}>
                        <summary>
                            <span>Day {String(day.day).padStart(2, "0")}</span>
                            {day.focus}
                        </summary>
                        <ul>{day.tasks.map((task, i) => <li key={i}>{task}</li>)}</ul>
                    </details>
                ))}
            </div>
        </section>
    )
}

function ReportLoading() {
    return (
        <main id="main-content" tabIndex={-1} className="interview-page">
            <p role="status">Loading your interview plan...</p>
            <div className="interview-layout report-skeleton" aria-hidden="true">
                <div /><div /><div />
            </div>
        </main>
    )
}

export default function Interview() {
    const { interviewId } = useParams()
    return <InterviewPlan key={interviewId} />
}

function InterviewPlan() {
    const [params, setParams] = useSearchParams()
    const active = NAV_ITEMS.find(item => item.id === params.get("section")) ?? NAV_ITEMS[0]
    const { report, loading, loadError, retry, downloading, downloadError, getResumePdf } = useInterview()

    const title = !loading && !loadError && report?.title
    usePageTitle(`${title || "Interview Plan"} \u2014 Rolefold`)

    if (loadError) {
        return (
            <main id="main-content" tabIndex={-1} className="report-error">
                <p role="alert">{loadError}</p>
                <button className="button primary-button" onClick={retry}>Retry report</button>
                <Link className="button" to="/dashboard">Back to dashboard</Link>
            </main>
        )
    }
    if (loading || !report) return <ReportLoading />

    const date = new Date(report.createdAt)
    const questions = active.id === "technical" ? report.technicalQuestions : report.behavioralQuestions

    function selectSection(section) {
        const next = new URLSearchParams(params)
        next.set("section", section)
        setParams(next, { replace: true })
    }

    return (
        <main id="main-content" tabIndex={-1} className="interview-page">
            <Link className="dashboard-link" to="/dashboard">← Dashboard</Link>
            <header className="report-heading">
                <div>
                    <h1>{report.title || "Interview Plan"}</h1>
                    {report.createdAt && Number.isFinite(date.getTime()) && (
                        <time dateTime={report.createdAt}>
                            Generated on {date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </time>
                    )}
                </div>
                <div className="report-download">
                    <button type="button" onClick={getResumePdf} disabled={downloading}
                        className="button primary-button">
                        {downloading ? "Preparing PDF..." : downloadError ? "Retry download" : "Download Resume ↓"}
                    </button>
                    {downloadError && <p role="alert">{downloadError}</p>}
                </div>
            </header>
            <div className="interview-layout">
                <nav className="interview-nav" aria-label="Report sections">
                    <p>Sections</p>
                    {NAV_ITEMS.map(item => (
                        <button type="button" key={item.id} aria-pressed={active.id === item.id}
                            onClick={() => selectSection(item.id)}>
                            <span aria-hidden="true">{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>
                <div className="interview-content">
                    {active.id === "roadmap"
                        ? <Roadmap days={report.preparationPlan} />
                        : <Questions key={active.id} title={active.label} items={questions} />}
                </div>
                <ReportSummary score={report.matchScore} scoreType={report.scoreType}
                    breakdown={report.skillBreakdown} gaps={report.skillGaps} />
            </div>
        </main>
    )
}
