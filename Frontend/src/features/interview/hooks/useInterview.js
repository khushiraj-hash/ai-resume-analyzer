import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf, deleteInterviewReport } from "../services/interview.api"
import { useContext, useEffect, useRef, useState } from "react"
import { InterviewContext } from "../InterviewContext"
import { rateLimitMessage } from "../../../services/api"
import { useParams } from "react-router"

function errorMessage(error, fallback) {
    if (error.response?.status === 429) return rateLimitMessage(error.response)
    if (error.code === "ERR_NETWORK") return "Cannot reach the server. Check your connection and try again."
    if (error.response?.status === 401) return "Your session expired. Please log in again."
    if (error.response?.status === 404) return "This interview report is unavailable."
    return fallback
}

export const useInterview = () => {
    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState("")
    const [attempt, setAttempt] = useState(0)
    const [page, setPageNumber] = useState(1)
    const [totalPages, setTotalPages] = useState(0)
    const [comparisonEligibility, setComparisonEligibility] = useState(0)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState("")
    const [generating, setGenerating] = useState(false)
    const [downloading, setDownloading] = useState(false)
    const [downloadError, setDownloadError] = useState("")
    const download = useRef(null)

    if (!context) throw new Error("useInterview must be used within an InterviewProvider")
    const { report, setReport, reports, setReports } = context

    const changePage = nextPage => {
        setLoading(true)
        setPageNumber(nextPage)
    }

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller

        async function load() {
            setLoading(true)
            setLoadError("")
            try {
                if (interviewId) {
                    const { interviewReport } = await getInterviewReportById(interviewId, signal)
                    if (interviewReport?._id !== interviewId) throw new Error("Unexpected report")
                    if (!signal.aborted) setReport(interviewReport)
                } else {
                    const { interviewReports, pagination, comparisonEligibility } = await getAllInterviewReports(page, signal)
                    if (signal.aborted) return
                    if (!Array.isArray(interviewReports) || !Number.isInteger(pagination?.totalPages)) {
                        throw new Error("Invalid report list")
                    }
                    // Another tab may have removed the last report on this page.
                    const lastPage = Math.max(1, pagination.totalPages)
                    if (page > lastPage) {
                        setPageNumber(lastPage)
                        return
                    }
                    setTotalPages(pagination.totalPages)
                    setComparisonEligibility(comparisonEligibility)
                    setReports(interviewReports)
                }
            } catch (error) {
                if (signal.aborted) return
                const message = interviewId ? "Could not load this report." : "Could not load your interview history."
                setLoadError(errorMessage(error, message))
            } finally {
                if (!signal.aborted) setLoading(false)
            }
        }

        load()
        return () => {
            controller.abort()
            download.current?.abort()
        }
    }, [interviewId, page, attempt, setReport, setReports])

    const removeReport = async id => {
        if (deleting) return false
        setDeleting(true)
        setDeleteError("")
        try {
            await deleteInterviewReport(id)
        } catch (error) {
            if (error.response?.status !== 404) {
                setDeleteError(errorMessage(error, "Could not delete this report. Please try again."))
                return false
            }
            // An already deleted report also needs to disappear from this list.
        } finally {
            setDeleting(false)
        }
        if (report?._id === id) setReport(null)
        setLoading(true)
        if (reports.length === 1 && page > 1) setPageNumber(page - 1)
        else setAttempt(value => value + 1)
        return true
    }

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setGenerating(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            return response.interviewReport
        } finally {
            setGenerating(false)
        }
    }

    const getResumePdf = async () => {
        if (download.current) return
        const controller = new AbortController()
        download.current = controller
        setDownloading(true)
        setDownloadError("")
        try {
            const pdf = await generateResumePdf({ interviewReportId: interviewId }, controller.signal)
            if (controller.signal.aborted) return
            if (!pdf.size || pdf.type !== "application/pdf") throw new Error("Invalid PDF")
            const link = document.createElement("a")
            link.href = URL.createObjectURL(pdf)
            link.download = `resume_${interviewId}.pdf`
            document.body.appendChild(link)
            try {
                link.click()
            } finally {
                link.remove()
                setTimeout(() => URL.revokeObjectURL(link.href), 1000)
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                const messages = {
                    413: "This report exceeds the PDF input limits. Generate a report with a shorter profile.",
                    503: "PDF generation is busy. Please try again shortly.",
                    504: "PDF generation timed out. Please try again."
                }
                setDownloadError(messages[error.response?.status] ?? errorMessage(error, "Could not download your resume."))
            }
        } finally {
            download.current = null
            setDownloading(false)
        }
    }

    return {
        report, reports, loading, loadError, retry: () => setAttempt(value => value + 1),
        page, changePage, totalPages, deleting, deleteError, clearDeleteError: () => setDeleteError(""), removeReport,
        comparisonEligibility, generating, generateReport, downloading, downloadError, getResumePdf
    }
}
