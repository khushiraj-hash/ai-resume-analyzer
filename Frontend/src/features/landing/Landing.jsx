import { usePageTitle } from "../../hooks/usePageTitle"
import { useState } from "react"
import { Link } from "react-router"
import Brand from "../../components/Brand"
import QuestionCard from "../interview/QuestionCard"
import { samples } from "./samples"
import "./landing.scss"

function SampleReport({ sample }) {
    const [section, setSection] = useState("Questions")

    return (
        <section id="sample" tabIndex={-1} aria-label="Sample report">
            <header aria-live="polite">
                <div>
                    <span>Sample report</span>
                    <h2>{sample.role}</h2>
                </div>
                <div className="sample-score">
                    <span>Recognized skill coverage</span>
                    <strong>{sample.score}%</strong>
                </div>
            </header>
            <div className="sample-switch" role="group" aria-label="Report section">
                {["Questions", "Skill gaps", "Plan"].map(label => (
                    <button key={label} aria-pressed={section === label} onClick={() => setSection(label)}>
                        {label}
                    </button>
                ))}
            </div>
            <div className="sample-content" key={section}>
                {section === "Questions" && sample.questions.map((item, index) => (
                    <QuestionCard key={item.question} item={item} index={index} />
                ))}
                {section === "Skill gaps" && (
                    <ul>{sample.gaps.map(gap => <li key={gap}>{gap}</li>)}</ul>
                )}
                {section === "Plan" && sample.plan.map((task, index) => (
                    <details key={task} open={index === 0}>
                        <summary>Day {index + 1}</summary>
                        <p>{task}</p>
                    </details>
                ))}
            </div>
        </section>
    )
}

export default function Landing() {
    usePageTitle("Rolefold \u2014 Your next role, decoded.")
    const [role, setRole] = useState(samples[0].role)
    const sample = samples.find(item => item.role === role)

    return (
        <div className="landing">
            <a className="skip-link" href="#main-content">Skip to content</a>
            <nav aria-label="Main">
                <Brand />
                <div className="section-links">
                    <a href="#how">How it works</a>
                    <a href="#sample">Sample report</a>
                    <a href="#faq">FAQ</a>
                </div>
                <div>
                    <Link to="/login">Sign in</Link>
                    <Link className="button" to="/register">Get started</Link>
                </div>
            </nav>

            <main id="main-content" tabIndex={-1}>
                <header className="role-hero">
                    <h1>Your next role,<br />
                        <span>decoded<b>.</b>
                            <svg viewBox="0 0 320 24" aria-hidden="true">
                                <path d="M4 20 Q142 -9 316 17" pathLength="1" />
                            </svg>
                        </span>
                    </h1>
                    <p>Pick a role to explore a sample interview plan.</p>
                    <div className="role-picker">
                        <select aria-label="Sample role" value={role} onChange={event => setRole(event.target.value)}>
                            {samples.map(item => <option key={item.role}>{item.role}</option>)}
                        </select>
                        <a className="button primary-button" href="#sample" aria-label="Explore selected report">→</a>
                    </div>
                </header>
                <SampleReport sample={sample} />

                <section id="how">
                    <h2>How it works</h2>
                    <ol>
                        <li><h3>Choose a job</h3>Paste the description of a role you want.</li>
                        <li><h3>Share your experience</h3>Upload your resume or write a short introduction.</li>
                        <li><h3>Practice with a plan</h3>Review skill gaps and rehearse questions tailored to the role.</li>
                    </ol>
                    <Link className="button primary-button" to="/register">Build my interview plan ↗</Link>
                </section>
                <section id="faq">
                    <h2>Common questions</h2>
                    <details>
                        <summary>Do I need an account to try Rolefold?</summary>
                        <p>No. The sample reports use fictional data in your browser. Sign up to create your own report.</p>
                    </details>
                    <details>
                        <summary>What does recognized skill coverage mean?</summary>
                        <p>It shows what percentage of the skills Rolefold recognizes in the job description appear in your resume or self-description. It cannot predict hiring decisions. Sample scores are illustrative.</p>
                    </details>
                    <details>
                        <summary>Can I practice without a resume?</summary>
                        <p>Yes. Describe your projects, skills and experience in the profile field instead.</p>
                    </details>
                </section>
            </main>
            <footer><Brand /><a href="#sample">Explore the sample ↑</a></footer>
        </div>
    )
}
