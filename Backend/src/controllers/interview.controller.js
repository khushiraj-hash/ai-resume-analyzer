const mongoose = require("mongoose")
const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const { calculateSkillCoverage } = require("../services/matching.service")
const { compareResumeVersions } = require("../services/comparison.service")
const interviewReportModel = require("../models/interviewReport.model")

const maxResumeLength = 30_000
const maxDescriptionLength = 5_000
const resumeTooLong = "Use a resume with up to 30,000 characters of text."
const maxPdfJobs = 2
let activePdfJobs = 0

async function readResume(file) {
    const parser = new pdfParse.PDFParse({ data: Uint8Array.from(file.buffer) })
    try {
        const { pages } = await parser.getText()
        // The combined text includes page numbers even for blank pages.
        return pages.map(page => page.text).join("\n").trim()
    } catch {
        return null
    } finally {
        await parser.destroy()
    }
}



/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {

    const { jobDescription, selfDescription = "" } = req.body || {}
    if (typeof jobDescription !== "string" || !jobDescription.trim() || jobDescription.length > 5000) {
        return res.status(400).json({ message: "Enter a job description of up to 5,000 characters." })
    }
    if (typeof selfDescription !== "string" || (!req.file && !selfDescription.trim())) {
        return res.status(400).json({ message: "Upload a PDF resume or enter a self-description." })
    }
    if (selfDescription.length > maxDescriptionLength) {
        return res.status(413).json({ message: "Use up to 5,000 characters for your self-description." })
    }

    let resume = ""
    if (req.file) {
        resume = await readResume(req.file)
        if (resume?.length > maxResumeLength) return res.status(413).json({ message: resumeTooLong })
        if (resume === null) {
            return res.status(422).json({ message: "Could not read this PDF. Try an undamaged, unlocked copy." })
        }
        if (!resume) {
            return res.status(422).json({ message: "No text found. Upload a PDF with selectable text or use a self-description." })
        }
    }

    const profile = {
        resume,
        selfDescription: selfDescription.trim(),
        jobDescription: jobDescription.trim()
    }

    const { coveragePercent, jobSkills, matchedSkills, missingSkills } = calculateSkillCoverage(profile)
    const aiReport = await generateInterviewReport(profile)

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        ...profile,
        ...aiReport,
        matchScore: coveragePercent,
        scoreType: "skill-coverage",
        skillBreakdown: { jobSkills, matchedSkills, missingSkills }
    })

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    })

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params
    if (!mongoose.isObjectIdOrHexString(interviewId)) {
        return res.status(400).json({ message: "Invalid interview report ID." })
    }

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


async function updateProgressController(req, res) {
    const { interviewId } = req.params
    const { dayId, taskIndex, completed } = req.body || {}
    if (!mongoose.isObjectIdOrHexString(interviewId) || !mongoose.isObjectIdOrHexString(dayId)
        || !Number.isSafeInteger(taskIndex) || taskIndex < 0 || typeof completed !== "boolean") {
        return res.status(400).json({ message: "Invalid roadmap update." })
    }

    // Match the day and task in the same array element before changing it.
    const operator = completed ? "$addToSet" : "$pull"
    const result = await interviewReportModel.updateOne({
        _id: interviewId,
        user: req.user.id,
        preparationPlan: { $elemMatch: { _id: dayId, [`tasks.${taskIndex}`]: { $exists: true } } }
    }, {
        [operator]: { "preparationPlan.$.completedTasks": taskIndex }
    })

    // Retrying a saved choice is a success even when nothing changed.
    if (!result.matchedCount) {
        return res.status(404).json({ message: "Roadmap task not found." })
    }
    res.sendStatus(204)
}

function positiveInteger(value, max) {
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null
    const number = Number(value)
    return number <= max ? number : null
}

async function getAllInterviewReportsController(req, res) {
    const { page: rawPage = "1", limit: rawLimit = "6" } = req.query
    const page = positiveInteger(rawPage, 1_000_000)
    const limit = positiveInteger(rawLimit, 20)
    if (!page || !limit) {
        return res.status(400).json({ message: "Use whole numbers for page (1 to 1000000) and limit (1 to 20)." })
    }

    const owner = { user: req.user.id }
    const uploads = { ...owner, resume: /\S/ }
    const uploadsOnly = req.query.uploadsOnly === "true"
    const filter = uploadsOnly ? uploads : owner
    const [interviewReports, totalReports, eligible] = await Promise.all([
        interviewReportModel.find(filter)
            .select(uploadsOnly ? "title createdAt jobDescription" : "title matchScore scoreType createdAt")
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        interviewReportModel.countDocuments(filter),
        // The dashboard only needs to distinguish zero, one and two or more uploads.
        uploadsOnly ? null : interviewReportModel.countDocuments(uploads).limit(2)
    ])

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports,
        comparisonEligibility: uploadsOnly ? Math.min(totalReports, 2) : eligible,
        pagination: { page, limit, totalReports, totalPages: Math.ceil(totalReports / limit) }
    })
}

async function compareReportsController(req, res) {
    const { previousReportId, currentReportId, target = req.file ? "previous" : "current", jobDescription: custom } = req.body || {}
    if (req.file && (currentReportId !== undefined || target === "current")) {
        return res.status(400).json({ message: "Choose either a current report or a new PDF." })
    }
    const ids = req.file ? [previousReportId] : [previousReportId, currentReportId]
    if (!ids.every(id => typeof id === "string" && mongoose.isObjectIdOrHexString(id))
        || (!req.file && previousReportId.toLowerCase() === currentReportId.toLowerCase())) {
        return res.status(400).json({ message: "Check your resume selections." })
    }
    if (!["previous", "current", "custom"].includes(target)) {
        return res.status(400).json({ message: "Choose a valid job description." })
    }
    if (target === "custom" && (typeof custom !== "string" || !custom.trim() || custom.length > 5000)) {
        return res.status(400).json({ message: "Enter a job description of up to 5,000 characters." })
    }

    const reports = await interviewReportModel.find({
        user: req.user.id,
        _id: { $in: ids }
    }).select("resume jobDescription").lean()
    if (reports.length !== ids.length) {
        return res.status(404).json({ message: "One or both reports were not found." })
    }

    // MongoDB does not guarantee the order of results for $in.
    const byId = new Map(reports.map(report => [String(report._id), report]))
    const [previous, current] = ids.map(id => byId.get(id.toLowerCase()))
    const jobDescription = target === "custom" ? custom.trim() : (target === "current" ? current : previous).jobDescription
    if (!previous.resume?.trim() || (!req.file && !current.resume?.trim())) {
        return res.status(422).json({ message: "Choose two reports with uploaded resumes." })
    }
    if (!jobDescription?.trim()) {
        return res.status(422).json({ message: "The selected job description is unavailable." })
    }

    if (previous.resume.length > maxResumeLength || current?.resume?.length > maxResumeLength) {
        return res.status(413).json({ message: resumeTooLong })
    }
    const currentResume = req.file ? await readResume(req.file) : current.resume
    if (currentResume?.length > maxResumeLength) return res.status(413).json({ message: resumeTooLong })
    if (!currentResume) {
        return res.status(422).json({ message: "Upload an unlocked PDF with selectable text." })
    }
    const comparison = compareResumeVersions({
        jobDescription,
        previousResume: previous.resume,
        currentResume
    })
    res.status(200).json({ target, comparison })
}

async function deleteInterviewReportController(req, res) {
    const { interviewId } = req.params
    if (!mongoose.isObjectIdOrHexString(interviewId)) {
        return res.status(400).json({ message: "Invalid interview report ID." })
    }

    const result = await interviewReportModel.deleteOne({ _id: interviewId, user: req.user.id })
    if (!result.deletedCount) {
        return res.status(404).json({ message: "Interview report not found." })
    }
    res.status(200).json({ message: "Interview report deleted." })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    if (!mongoose.isObjectIdOrHexString(interviewReportId)) {
        return res.status(400).json({
            message: "Invalid interview report ID."
        })
    }

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    if (resume?.length > maxResumeLength || selfDescription?.length > maxDescriptionLength) {
        return res.status(413).json({ message: "This report exceeds the PDF input limits." })
    }
    if (activePdfJobs >= maxPdfJobs) {
        return res.status(503).json({ message: "PDF generation is busy. Please try again shortly." })
    }

    // Reserve capacity before requesting AI content or launching Chrome.
    activePdfJobs++
    let pdfBuffer
    try {
        pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })
    } finally {
        activePdfJobs--
    }

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}

module.exports = {
    updateProgressController,
    compareReportsController,
    generateInterViewReportController, getInterviewReportByIdController,
    getAllInterviewReportsController, deleteInterviewReportController, generateResumePdfController
}
