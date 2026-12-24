import { usePageTitle } from "../../../hooks/usePageTitle"
import { useAuthValidation } from "../hooks/useAuthValidation"
import PasswordField from "../components/PasswordField"
import Brand from "../../../components/Brand"
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import "../auth.form.scss"
import { useAuth, getAuthErrorMessage } from '../hooks/useAuth'

const Login = () => {
    usePageTitle("Login \u2014 Rolefold")

    const { loading, submitting, handleLogin } = useAuth()
    const { errors, checkField, validate } = useAuthValidation()
    const [error, setError] = useState("")
    const navigate = useNavigate()

    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting) return
        setError("")
        if (!validate(e.currentTarget)) return

        try {
            const loggedIn = await handleLogin({ email: email.trim(), password })
            if (loggedIn) navigate("/dashboard")
        } catch (err) {
            setError(getAuthErrorMessage(err))
        }
    }

    if (loading) {
        return (<main className="auth-page"><p role="status">Checking your session&hellip;</p></main>)
    }


    return (
        <main className="auth-page">
            <div className="form-container">
                <Link className="brand-link" to="/" aria-label="Rolefold home"><Brand /></Link>
                <h1>Login</h1>
                <form noValidate onBlur={checkField} onChange={checkField} onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setEmail(e.target.value) }}
                            autoComplete="username" type="email" aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? "email-error" : undefined}
                            id="email" name='email' placeholder="you@example.com" />
                        <span id="email-error" className="field-error" aria-live="polite">{errors.email}</span>
                    </div>
                    <PasswordField
                        error={errors.password}
                        autoComplete="current-password"
                        disabled={submitting}
                        onChange={e => setPassword(e.target.value)}
                    />
                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <button type="submit" className="button primary-button" disabled={submitting}>
                        <span role="status">{submitting ? "Logging in\u2026" : "Login"}</span>
                    </button>
                </form>
                <p>Don't have an account? <Link to={"/register"} >Register</Link> </p>
            </div>
        </main>
    )
}

export default Login
