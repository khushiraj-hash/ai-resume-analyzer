import { createBrowserRouter, Outlet } from "react-router"
import { AuthProvider } from "./features/auth/auth.context.jsx"
import { InterviewProvider } from "./features/interview/interview.context.jsx"
import Login from "./features/auth/pages/Login"
import Register from "./features/auth/pages/Register"
import Protected from "./features/auth/components/Protected"
import Home from "./features/interview/pages/Home"
import Interview from "./features/interview/pages/interview"
import Landing from "./features/landing/Landing"

export const router = createBrowserRouter([
    { path: "/", element: <Landing /> },
    {
        // Restore the session only when entering the app.
        element: (
            <AuthProvider>
                <InterviewProvider>
                    <Outlet />
                </InterviewProvider>
            </AuthProvider>
        ),
        children: [
            { path: "/login", element: <Login /> },
            { path: "/register", element: <Register /> },
            { path: "/dashboard", element: <Protected><Home /></Protected> },
            { path: "/interview/:interviewId", element: <Protected><Interview /></Protected> }
        ]
    }
])
