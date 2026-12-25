import api from "../../../services/api"


/**
 * @description Service to generate interview report based on user self description, resume and job description.
 */
export const generateInterviewReport = async ({ jobDescription, selfDescription, resumeFile }) => {

    const formData = new FormData()
    formData.append("jobDescription", jobDescription)
    formData.append("selfDescription", selfDescription)
    if (resumeFile) {
        formData.append("resume", resumeFile)
    }

    const response = await api.post("/api/interview/", formData)

    return response.data

}


/**
 * @description Service to get interview report by interviewId.
 */
export const getInterviewReportById = async (interviewId, signal) => {
    const response = await api.get(`/api/interview/report/${interviewId}`, { signal })

    return response.data
}


/**
 * @description Fetch one page of the signed-in user's history.
 */
export const getAllInterviewReports = async (page, signal) => {
    const response = await api.get("/api/interview/", { params: { page, limit: 6 }, signal })

    return response.data
}


export const deleteInterviewReport = id => api.delete(`/api/interview/report/${id}`)

export const saveTaskProgress = (reportId, dayId, taskIndex, completed) =>
    api.patch(`/api/interview/report/${reportId}/progress`, { dayId, taskIndex, completed })

export async function getResumeReports(page, signal) {
    const { data } = await api.get("/api/interview/", { params: { page, limit: 20, uploadsOnly: true }, signal })
    return data
}

export async function compareReports({ previousReportId, currentReportId, target, jobDescription, resume }, signal) {
    const fields = { previousReportId, target }
    if (target === "custom") fields.jobDescription = jobDescription
    let body = { ...fields, currentReportId }
    if (resume) {
        body = new FormData()
        for (const [key, value] of Object.entries(fields)) body.append(key, value)
        body.append("resume", resume)
    }
    const { data } = await api.post("/api/interview/compare", body, { signal })
    return data.comparison
}

/**
 * @description Service to generate resume pdf based on user self description, resume content and job description.
 */
export const generateResumePdf = async ({ interviewReportId }, signal) => {
    const response = await api.post(`/api/interview/resume/pdf/${interviewReportId}`, null, {
        responseType: "blob",
        signal
    })

    return response.data
}
