import { useState } from "react"

export default function PasswordField({ autoComplete, disabled, error, onChange }) {
    const [visible, setVisible] = useState(false)
    const action = visible ? "Hide" : "Show"

    return (
        <div className="input-group">
            <label htmlFor="password">Password</label>
            <div className="password-field">
                <input
                    id="password"
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete={autoComplete}
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-required="true"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "password-error" : undefined}
                    placeholder={autoComplete === "new-password" ? "At least 15 characters" : "Enter password"}
                    disabled={disabled}
                    onChange={onChange}
                />
                <button
                    type="button"
                    aria-label={`${action} password`}
                    aria-controls="password"
                    disabled={disabled}
                    onClick={() => setVisible(previous => !previous)}
                >
                    {action}
                </button>
            </div>
            <span id="password-error" className="field-error" aria-live="polite">{error}</span>
        </div>
    )
}
