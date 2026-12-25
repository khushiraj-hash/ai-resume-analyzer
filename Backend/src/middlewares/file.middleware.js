const multer = require("multer")


const receiveResume = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 3 * 1024 * 1024,
        files: 1,
        fields: 3,
        fieldSize: 24 * 1024
    }
}).single("resume")


function uploadResume(req, res, next) {
    receiveResume(req, res, error => {
        if (error?.code === "LIMIT_FIELD_VALUE") {
            return res.status(413).json({ message: "Keep each description within 5,000 characters." })
        }
        if (error?.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ message: "Resume must be 3 MB or smaller." })
        }
        if (error) {
            return res.status(400).json({ message: "Upload one PDF and check your form fields." })
        }

        const file = req.file
        if (file && (!file.originalname.toLowerCase().endsWith(".pdf") ||
            file.mimetype !== "application/pdf" ||
            !file.buffer.subarray(0, 5).equals(Buffer.from("%PDF-")))) {
            return res.status(415).json({ message: "Please upload a valid PDF resume." })
        }
        next()
    })
}

module.exports = uploadResume
