import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../auth.context";
import { rateLimitMessage } from "../../../services/api";
import { login, register, logout, getMe } from "../services/auth.api";



export const useAuth = () => {

    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading } = context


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
        setLoading(true)
        try {
            const data = await logout()
            setUser(null)
        } catch (err) {

        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {

        const getAndSetUser = async () => {
            try {

                const data = await getMe()
                setUser(data.user)
            } catch (err) { } finally {
                setLoading(false)
            }
        }

        getAndSetUser()

    }, [])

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
        "Please provide username, email and password"
    ].includes(message)) {
        return message + "."
    }
    return "Something went wrong. Please try again."
}
