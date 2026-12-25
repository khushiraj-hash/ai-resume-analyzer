import { useNavigate } from "react-router";
import { useContext, useRef, useState } from "react";
import { AuthContext } from "../AuthContext";
import { rateLimitMessage } from "../../../services/api";
import { login, register, logout } from "../services/auth.api";



export const useAuth = () => {

    const navigate = useNavigate()
    const context = useContext(AuthContext)
    const { user, setUser, loading } = context


    const [submitting, setSubmitting] = useState(false)
    const pending = useRef(false)

    const authenticate = async (request, credentials) => {
        // A second submit can arrive before React disables the button.
        if (pending.current) return false
        pending.current = true
        setSubmitting(true)
        try {
            const data = await request(credentials)
            if (!data?.user?.id) throw new Error("Missing authenticated user")
            setUser(data.user)
            return true
        } finally {
            pending.current = false
            setSubmitting(false)
        }
    }

    const handleLogin = credentials => authenticate(login, credentials)
    const handleRegister = credentials => authenticate(register, credentials)

    const handleLogout = async () => {
        if (pending.current) return
        pending.current = true
        setSubmitting(true)
        try {
            await logout()
            // The public route unmounts both providers, clearing user and report state.
            await navigate("/", { replace: true })
        } finally {
            pending.current = false
            setSubmitting(false)
        }
    }

    return { user, loading, submitting, handleRegister, handleLogin, handleLogout }
}

export function getAuthErrorMessage(error) {
    if (error.response?.status === 429) return rateLimitMessage(error.response)
    if (error.code === "ERR_NETWORK" || error.code === "ECONNABORTED") {
        return "Unable to connect to the server. Please try again."
    }
    const message = error.response?.data?.message
    if (error.response?.status === 400 && [
        "Invalid email or password",
        "Account already exists with this email address or username",
        "Enter a username of up to 50 characters",
        "Enter a valid email address",
        "Use at least 15 characters and at most 72 bytes for your password",
        "Please provide username, email and password"
    ].includes(message)) {
        return message + "."
    }
    return "Something went wrong. Please try again."
}
