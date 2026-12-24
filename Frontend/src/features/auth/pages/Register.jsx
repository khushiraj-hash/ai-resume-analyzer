import Brand from "../../../components/Brand"
import "../auth.form.scss"
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useAuth, getAuthErrorMessage } from '../hooks/useAuth'

const Register = () => {

    const navigate = useNavigate()
    const [ username, setUsername ] = useState("")
    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")

    const { loading, submitting, handleRegister } = useAuth()
    const [error, setError] = useState("")
    
    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting) return
        if (!username.trim() || !email.trim() || !password) {
            setError("Please complete the required fields.")
            return
        }

        setError("")
        try {
            const registered = await handleRegister({ username: username.trim(), email: email.trim(), password })
            if (registered) navigate("/dashboard")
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
                <h1>Register</h1>

                <form onSubmit={handleSubmit}>

                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input disabled={submitting} aria-required="true"
                            onChange={(e) => { setUsername(e.target.value) }}
                            type="text" id="username" name='username' placeholder='Enter username' />
                    </div>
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
                        {submitting ? "Registering..." : "Register"}
                    </button>

                </form>

                <p>Already have an account? <Link to={"/login"} >Login</Link> </p>
            </div>
        </main>
    )
}

export default Register
