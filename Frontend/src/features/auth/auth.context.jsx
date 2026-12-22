import { useEffect, useState } from "react"
import { AuthContext } from "./AuthContext"
import { getMe } from "./services/auth.api"

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        async function restoreSession() {
            try {
                const data = await getMe(signal)
                if (!signal.aborted) setUser(data.user)
            } catch {
                if (!signal.aborted) setUser(null)
            } finally {
                if (!signal.aborted) setLoading(false)
            }
        }
        restoreSession()
        return () => controller.abort()
    }, [])

    return (
        <AuthContext.Provider value={{user,setUser,loading,setLoading}} >
            {children}
        </AuthContext.Provider>
    )

}
