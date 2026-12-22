import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
import { useContext, useEffect, useRef, useState } from "react"
import { InterviewContext } from "../interview.context"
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
    const [generating, setGenerating] = useState(false)
    const [downloading, setDownloading] = useState(false)
    const [downloadError, setDownloadError] = useState("")
    const download = useRef(null)

    if (!context) throw new Error("useInterview must be used within an InterviewProvider")
    const { report, setReport, reports, setReports } = context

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
                    const { interviewReports } = await getAllInterviewReports(signal)
                    if (!Array.isArray(interviewReports)) throw new Error("Invalid report list")
                    if (!signal.aborted) setReports(interviewReports)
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
    }, [interviewId, attempt, setReport, setReports])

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
                setDownloadError(errorMessage(error, "Could not download your resume."))
            }
        } finally {
            download.current = null
            setDownloading(false)
        }
    }

    return {
        report, reports, loading, loadError, retry: () => setAttempt(value => value + 1),
        generating, generateReport, downloading, downloadError, getResumePdf
    }
}
