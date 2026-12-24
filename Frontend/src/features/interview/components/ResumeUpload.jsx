import { useState } from "react"

export default function ResumeUpload({ file, disabled, missing, onSelect }) {
    const [dragging, setDragging] = useState(false)
    const [error, setError] = useState("")

    const descriptions = ["resume-help", error && "resume-error", missing && "profile-error"]
        .filter(Boolean).join(" ")

    function selectFiles(files) {
        if (disabled || !files.length) return
        const first = files[0]
        let message = ""
        if (files.length !== 1) {
            message = "Choose one resume at a time."
        } else if (!first.name.toLowerCase().endsWith(".pdf") || first.type !== "application/pdf") {
            message = "Please upload a PDF resume."
        } else if (!first.size) {
            message = "This PDF is empty. Choose another file."
        } else if (first.size > 3 * 1024 * 1024) {
            message = "Resume must be 3 MB or smaller."
        }
        setError(message)
        onSelect(message ? null : first)
    }

    return (
        <div>
            <label className={dragging ? "dropzone dragging" : "dropzone"}
                onDragOver={event => {
                    event.preventDefault()
                    if (!disabled) setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={event => {
                    event.preventDefault()
                    setDragging(false)
                    selectFiles(event.dataTransfer.files)
                }}>
                <input type="file" id="resume" name="resume" accept=".pdf,application/pdf"
                    aria-label="Upload resume" aria-invalid={Boolean(error || missing)}
                    aria-describedby={descriptions}
                    onChange={event => {
                        selectFiles(event.target.files)
                        // The selected File lives in React. Allow selecting it again after removal.
                        event.target.value = ""
                    }} />
                <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none"
                    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4" />
                </svg>
                <strong>Upload resume</strong>
                <span>Drag and drop or <b>browse</b></span>
                <small id="resume-help">PDF · Up to 3 MB</small>
            </label>
            {file && (
                <div className="selected-file">
                    <span role="status">{file.name} · {Math.ceil(file.size / 1024)} KB</span>
                    <button type="button" onClick={() => onSelect(null)}>Remove</button>
                </div>
            )}
            {error && <p id="resume-error" role="alert">{error}</p>}
        </div>
    )
}
