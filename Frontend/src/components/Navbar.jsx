import { useEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router"
import { useAuth } from "../features/auth/hooks/useAuth"
import "../style/navbar.scss"
import Brand from "./Brand"

export default function Navbar() {
    const { user, handleLogout, submitting } = useAuth()
    const [open, setOpen] = useState(false)
    const [error, setError] = useState("")
    const account = useRef(null)
    const trigger = useRef(null)
    const { pathname, hash } = useLocation()
    const history = hash === "#reports" || pathname.startsWith("/interview/")
    const name = user.username || user.email || "Account"

    useEffect(() => {
        if (!open) return
        function closeOutside(event) {
            if (!account.current?.contains(event.target)) setOpen(false)
        }
        function escape(event) {
            if (event.key === "Escape") {
                setOpen(false)
                trigger.current?.focus()
            }
        }
        document.addEventListener("pointerdown", closeOutside)
        document.addEventListener("focusin", closeOutside)
        document.addEventListener("keydown", escape)
        return () => {
            document.removeEventListener("pointerdown", closeOutside)
            document.removeEventListener("focusin", closeOutside)
            document.removeEventListener("keydown", escape)
        }
    }, [open])

    async function signOut() {
        setError("")
        try {
            await handleLogout()
        } catch {
            setError("Could not log out. Please try again.")
            setOpen(true)
        }
    }

    const links = (
        <>
            <Link to="/dashboard" aria-current={!history ? "page" : undefined}
                onClick={() => setOpen(false)}>Dashboard</Link>
            <Link to="/dashboard#reports" aria-current={history ? "location" : undefined}
                onClick={() => setOpen(false)}>My Reports</Link>
        </>
    )

    return (
        <nav className="app-nav" aria-label="Workspace">
            <Link to="/dashboard" aria-label="Rolefold dashboard"><Brand /></Link>
            <div className="desktop-links">{links}</div>
            <div className="account" ref={account}>
                <button ref={trigger} className="account-toggle" type="button"
                    aria-expanded={open} aria-controls="account-panel"
                    aria-label={`Account and navigation for ${name}`}
                    onClick={() => setOpen(value => !value)}>
                    <span className="initial">{Array.from(name)[0].toUpperCase()}</span>
                    <span className="account-name">{name}</span>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"
                        stroke="currentColor" strokeWidth="1.6" fill="none">
                        <path className="chevron" d="M5 8l5 5 5-5" />
                        <path className="hamburger" d="M2 5h16M2 10h16M2 15h16" />
                    </svg>
                </button>
                <div id="account-panel" hidden={!open}>
                    <strong>{name}</strong>
                    <p>{user.email}</p>
                    <div className="mobile-links">{links}</div>
                    <button className="logout" type="button" disabled={submitting} onClick={signOut}>
                        {submitting ? "Logging out…" : "Log out"}
                    </button>
                    {error && <p role="alert">{error}</p>}
                </div>
            </div>
        </nav>
    )
}
