import { useEffect, useState } from 'react'

function PracticeAnswer({ answer }) {
    const [revealed, setRevealed] = useState(false)
    const [feedback, setFeedback] = useState("")

    useEffect(() => {
        if (!feedback) return
        const timer = setTimeout(() => setFeedback(""), 3000)
        return () => clearTimeout(timer)
    }, [feedback])

    async function copyAnswer() {
        try {
            await navigator.clipboard.writeText(answer)
            setFeedback("Copied")
        } catch {
            setFeedback("Copy unavailable. Select the answer to copy it manually.")
        }
    }

    return (
        <div className="q-card__section">
            <div className="answer-actions">
                <button type="button" aria-expanded={revealed} onClick={() => {
                    setFeedback("")
                    setRevealed(!revealed)
                }}>
                    {revealed ? "Hide Model Answer" : "Reveal Model Answer"}
                </button>
                {revealed && <button type="button" onClick={copyAnswer}>Copy answer</button>}
            </div>
            {revealed && <p>{answer}</p>}
            <span role="status">{feedback}</span>
        </div>
    )
}

export default function QuestionCard({ item, index, expanded, onToggle, practice = false }) {
    // Sample cards manage their own state. Reports coordinate cards for Expand all.
    const [localOpen, setLocalOpen] = useState(false)
    const open = expanded ?? localOpen

    return (
        <div className="q-card">
            <button type="button" aria-expanded={open} className="q-card__header"
                onClick={onToggle ?? (() => setLocalOpen(!open))}>
                <span className="q-card__index">{String(index + 1).padStart(2, "0")}</span>
                <span className="q-card__question">{item.question}</span>
                <span aria-hidden="true" className="q-card__chevron">{open ? "−" : "+"}</span>
            </button>
            {open && (
                <div className="q-card__body">
                    <div className="q-card__section">
                        <span className="q-card__tag q-card__tag--intention">Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    {practice ? <PracticeAnswer answer={item.answer} /> : (
                        <div className="q-card__section">
                            <span className="q-card__tag q-card__tag--answer">Model Answer</span>
                            <p>{item.answer}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
