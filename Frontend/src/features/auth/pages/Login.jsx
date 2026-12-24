import Brand from "../../../components/Brand"
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import "../auth.form.scss"
import { useAuth, getAuthErrorMessage } from '../hooks/useAuth'

const Login = () => {

    const { loading, submitting, handleLogin } = useAuth()
    const [error, setError] = useState("")
    const navigate = useNavigate()

    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting) return
        if (!email.trim() || !password) {
            setError("Please complete the required fields.")
            return
        }

        setError("")
        try {
            const loggedIn = await handleLogin({ email: email.trim(), password })
            if (loggedIn) navigate("/dashboard")
        } catch (err) {
            setError(getAuthErrorMessage(err))
        }
    }

    if(loading){
        return (<main className="loading-screen"><h1>Loading.......</h1></main>)
    }


    return (
        <main className="auth-page">
            <div className="form-container">
                <Brand />
                <h1>Login</h1>
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setEmail(e.target.value) }}
                            type="email" id="email" name='email' placeholder='Enter email address' />
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setPassword(e.target.value) }}
                            type="password" id="password" name='password' placeholder='Enter password' />
                    </div>
                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <button type="submit" className="button primary-button" disabled={submitting}>
                        {submitting ? "Logging in..." : "Login"}
                    </button>
                </form>
                <p>Don't have an account? <Link to={"/register"} >Register</Link> </p>
            </div>
        </main>
    )
}

export default Login
