const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const uploadResume = require("../middlewares/file.middleware")
const { reportLimit, pdfLimit, comparisonUploadLimit } = require("../middlewares/rateLimit.middleware")

const interviewRouter = express.Router()



/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser, reportLimit, uploadResume, interviewController.generateInterViewReportController)
interviewRouter.post("/compare", authMiddleware.authUser,
    (req, res, next) => req.is("multipart/form-data") ? comparisonUploadLimit(req, res, next) : next(),
    uploadResume, interviewController.compareReportsController)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interviewId.
 * @access private
 */
interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController)
interviewRouter.patch("/report/:interviewId/progress", authMiddleware.authUser, interviewController.updateProgressController)
interviewRouter.delete("/report/:interviewId", authMiddleware.authUser, interviewController.deleteInterviewReportController)


/**
 * @route GET /api/interview/
 * @description Get a page of the logged-in user's reports, newest first.
 * @access private
 */
interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController)


/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description generate resume pdf on the basis of user self description, resume content and job description.
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware.authUser, pdfLimit, interviewController.generateResumePdfController)



module.exports = interviewRouter
