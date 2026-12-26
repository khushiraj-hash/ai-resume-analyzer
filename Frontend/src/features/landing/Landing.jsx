import { usePageTitle } from "../../hooks/usePageTitle"
import { useState } from "react"
import { Link } from "react-router"
import Brand from "../../components/Brand"
import QuestionCard from "../interview/QuestionCard"
import { samples } from "./samples"
import "./landing.scss"

function SamplePlan({ sample }) {
    const key = "rolefold:demo:plan:" + sample.role
    const [done, setDone] = useState(() => {
        try {
            const saved = JSON.parse(sessionStorage.getItem(key))
            return sample.plan.filter(task => Array.isArray(saved) && saved.includes(task))
        } catch {
            return []
        }
    })

    function save(tasks) {
        setDone(tasks)
        try {
            sessionStorage.setItem(key, JSON.stringify(tasks))
        } catch {
            // The checklist still works in memory when browser storage is blocked.
        }
    }

    return (
        <div className="sample-plan">
            <div className="roadmap-progress">
                <label htmlFor="sample-progress">
                    {done.length} of {sample.plan.length} tasks completed
                    <b>{Math.round(100 * done.length / sample.plan.length)}%</b>
                </label>
                <progress id="sample-progress" value={done.length} max={sample.plan.length} />
            </div>
            {sample.plan.map((task, index) => (
                <label className="sample-task" key={task}>
                    <input type="checkbox" checked={done.includes(task)}
                        onChange={e => save(e.target.checked ? [...done, task] : done.filter(item => item !== task))} />
                    <span>Day {index + 1} · {task}</span>
                </label>
            ))}
            <button type="button" disabled={!done.length} onClick={() => save([])}>Reset progress</button>
            <small>Demo progress stays in this tab.</small>
        </div>
    )
}

function SampleReport({ sample }) {
    const [section, setSection] = useState("Skill match")
    const [version, setVersion] = useState("current")
    const result = import.meta.env.SAMPLE_COMPARISONS[sample.role]
    const score = result[version]

    return (
        <section id="sample" tabIndex={-1} aria-label="Sample report">
            <header aria-live="polite">
                <div>
                    <span>Fictional report · {version === "current" ? "Current" : "Previous"} resume</span>
                    <h2>{sample.role}</h2>
                </div>
                <div className="sample-score">
                    <span>Recognized skill coverage</span>
                    <strong>{score.coveragePercent}%</strong>
                </div>
            </header>
            <div className="sample-switch" role="group" aria-label="Report section">
                {["Skill match", "Compare resumes", "Questions", "Plan"].map(label => (
                    <button key={label} aria-pressed={section === label} onClick={() => setSection(label)}>
                        {label}
                    </button>
                ))}
            </div>
            <div className="sample-content" key={section}>
                {section === "Questions" && sample.questions.map((item, index) => (
                    <QuestionCard key={item.question} item={item} index={index} />
                ))}
                {(section === "Skill match" || section === "Compare resumes") && (
                    <div className="sample-match">
                        <p>{sample.jobDescription}</p>
                        <div className="sample-versions" role="group" aria-label="Select fictional resume">
                            {["previous", "current"].map(id => (
                                <button type="button" key={id} aria-pressed={version === id} onClick={() => setVersion(id)}>
                                    {id === "previous" ? "Previous" : "Current"} resume · {result[id].coveragePercent}%
                                </button>
                            ))}
                        </div>
                        <p aria-live="polite">{version === "current" ? sample.currentResume : sample.previousResume}</p>
                        {section === "Skill match" ? (
                            <>
                                <h3>{score.matchedSkills.length} of {score.jobSkills.length} recognized skills matched</h3>
                                <dl>
                                    <div><dt>Matched</dt><dd>{score.matchedSkills.join(", ")}</dd></div>
                                    <div><dt>Missing</dt><dd>{score.missingSkills.join(", ") || "None"}</dd></div>
                                </dl>
                                <details>
                                    <summary>Practice suggestions</summary>
                                    <ul>{sample.gaps.map(gap => <li key={gap}>{gap}</li>)}</ul>
                                </details>
                            </>
                        ) : (
                            <>
                                <h3>What changed from previous to current</h3>
                                <dl>
                                    <div><dt>Newly matched</dt><dd>{result.newlyMatched.join(", ") || "None"}</dd></div>
                                    <div><dt>No longer matched</dt><dd>{result.noLongerMatched.join(", ") || "None"}</dd></div>
                                    <div><dt>Still missing</dt><dd>{result.stillMissing.join(", ") || "None"}</dd></div>
                                </dl>
                            </>
                        )}
                    </div>
                )}
                {section === "Plan" && <SamplePlan key={sample.role} sample={sample} />}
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
                    {import.meta.env.PROD ? <a className="button" href="#sample">Try the demo</a>
                        : <Link className="button" to="/register">Get started</Link>}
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
                        <li><h3>Choose a job</h3>{import.meta.env.PROD ? "Select a sample role above." : "Paste the description of a role you want."}</li>
                        {import.meta.env.PROD
                            ? <li><h3>Explore the report</h3>See how a fictional candidate matches the role.</li>
                            : <li><h3>Share your experience</h3>Upload your resume or write a short introduction.</li>}
                        <li><h3>Practice with a plan</h3>Review skill gaps and rehearse questions tailored to the role.</li>
                    </ol>
                    {import.meta.env.PROD ? <a className="button primary-button" href="#sample">Explore the sample ↗</a>
                        : <Link className="button primary-button" to="/register">Build my interview plan ↗</Link>}
                </section>
                <section id="faq">
                    <h2>Common questions</h2>
                    <details>
                        <summary>Do I need an account to try Rolefold?</summary>
                        <p>No. The sample reports use fictional data in your browser. {!import.meta.env.PROD && "Sign up to create your own report."}</p>
                    </details>
                    <details>
                        <summary>What does recognized skill coverage mean?</summary>
                        <p>It shows what percentage of the skills Rolefold recognizes in the job description appear in your resume or self-description. It cannot predict hiring decisions. The demo uses the same matching algorithm on fictional resumes.</p>
                    </details>
                    <details>
                        <summary>Can I practice without a resume?</summary>
                        <p>{import.meta.env.PROD
                            ? "Yes. Practice with a fictional report. Resume uploads and AI generation are disabled in this public demo."
                            : "Yes. Describe your projects, skills and experience in the profile field instead."}</p>
                    </details>
                </section>
            </main>
            <footer><Brand /><a href="#sample">Explore the sample ↑</a></footer>
        </div>
    )
}
