const mongoose = require("mongoose")
const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const { calculateSkillCoverage } = require("../services/matching.service")
const interviewReportModel = require("../models/interviewReport.model")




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

    let resume = ""
    if (req.file) {
        const parser = new pdfParse.PDFParse({ data: Uint8Array.from(req.file.buffer) })
        try {
            const { pages } = await parser.getText()
            // The combined text includes page numbers even for blank pages.
            resume = pages.map(page => page.text).join("\n").trim()
        } catch {
            return res.status(422).json({ message: "Could not read this PDF. Try an undamaged, unlocked copy." })
        } finally {
            await parser.destroy()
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
    const [interviewReports, totalReports] = await Promise.all([
        interviewReportModel.find(owner)
            .select("title matchScore scoreType createdAt")
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        interviewReportModel.countDocuments(owner)
    ])

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports,
        pagination: { page, limit, totalReports, totalPages: Math.ceil(totalReports / limit) }
    })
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

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}

module.exports = {
    generateInterViewReportController, getInterviewReportByIdController,
    getAllInterviewReportsController, deleteInterviewReportController, generateResumePdfController
}
