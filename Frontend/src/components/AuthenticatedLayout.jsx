import { Outlet, useLocation } from "react-router"
import { useLayoutEffect } from "react"
import { useAuth } from "../features/auth/hooks/useAuth"
import { InterviewProvider } from "../features/interview/interview.context"
import Navbar from "./Navbar"

export default function AuthenticatedLayout() {
    const { user } = useAuth()
    const location = useLocation()

    useLayoutEffect(() => {
        if (location.hash === "#reports") {
            const history = document.getElementById("reports")
            history?.focus({ preventScroll: true })
            history?.scrollIntoView()
        } else {
            window.scrollTo(0, 0)
        }
    }, [location])

    return (
        <div className="app-shell">
            <a className="skip-link" href="#main-content">Skip to content</a>
            <Navbar />
            <InterviewProvider key={user.id}>
                <Outlet />
            </InterviewProvider>
        </div>
    )
}
