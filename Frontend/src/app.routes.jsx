import { createBrowserRouter, Outlet } from "react-router"
import { AuthProvider } from "./features/auth/auth.context.jsx"
import AuthenticatedLayout from "./components/AuthenticatedLayout"
import Login from "./features/auth/pages/Login"
import Register from "./features/auth/pages/Register"
import Protected from "./features/auth/components/Protected"
import Home from "./features/interview/pages/Home"
import Compare from "./features/interview/pages/Compare"
import Interview from "./features/interview/pages/interview"
import Landing from "./features/landing/Landing"

export const router = createBrowserRouter([
    { path: "/", element: <Landing /> },
    {
        // Restore the session only when entering the app.
        element: <AuthProvider><Outlet /></AuthProvider>,
        children: [
            { path: "/login", element: <Login /> },
            { path: "/register", element: <Register /> },
            {
                element: <Protected><AuthenticatedLayout /></Protected>,
                children: [
                    { path: "/dashboard", element: <Home /> },
                    { path: "/interview/compare", element: <Compare /> },
                    { path: "/interview/:interviewId", element: <Interview /> }
                ]
            }
        ]
    }
])
