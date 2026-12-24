import { usePageTitle } from "../../../hooks/usePageTitle"
import { useAuthValidation } from "../hooks/useAuthValidation"
import PasswordField from "../components/PasswordField"
import Brand from "../../../components/Brand"
import "../auth.form.scss"
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useAuth, getAuthErrorMessage } from '../hooks/useAuth'

const Register = () => {
    usePageTitle("Register \u2014 Rolefold")

    const navigate = useNavigate()
    const [ username, setUsername ] = useState("")
    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")

    const { loading, submitting, handleRegister } = useAuth()
    const { errors, checkField, validate } = useAuthValidation()
    const [error, setError] = useState("")
    
    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting) return
        setError("")
        if (!validate(e.currentTarget)) return

        try {
            const registered = await handleRegister({ username: username.trim(), email: email.trim(), password })
            if (registered) navigate("/dashboard")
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
                <h1>Register</h1>

                <form noValidate onBlur={checkField} onChange={checkField} onSubmit={handleSubmit}>

                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setUsername(e.target.value) }}
                            autoComplete="username" type="text" aria-invalid={Boolean(errors.username)}
                            aria-describedby={errors.username ? "username-error" : undefined}
                            id="username" name='username' placeholder='Enter username' />
                        <span id="username-error" className="field-error" aria-live="polite">{errors.username}</span>
                    </div>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setEmail(e.target.value) }}
                            autoComplete="email" type="email" aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? "email-error" : undefined}
                            id="email" name='email' placeholder="you@example.com" />
                        <span id="email-error" className="field-error" aria-live="polite">{errors.email}</span>
                    </div>
                    <PasswordField
                        error={errors.password}
                        autoComplete="new-password"
                        disabled={submitting}
                        onChange={e => setPassword(e.target.value)}
                    />
                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <button type="submit" className="button primary-button" disabled={submitting}>
                        <span role="status">{submitting ? "Registering\u2026" : "Register"}</span>
                    </button>

                </form>

                <p>Already have an account? <Link to={"/login"} >Login</Link> </p>
            </div>
        </main>
    )
}

export default Register
