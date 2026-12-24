import { useState } from "react"

function fieldError(input) {
    const { name, value, validity } = input
    if (name === "username" && !value.trim()) return "Enter your username."
    if (name === "email" && !value.trim()) return "Enter your email address."
    if (name === "email" && validity.typeMismatch) return "Enter a valid email address."
    if (name === "password" && !value) return "Enter your password."
    return ""
}

export function useAuthValidation() {
    const [errors, setErrors] = useState({})

    function checkField(event) {
        const input = event.target
        if (!(input instanceof HTMLInputElement)) return
        if (event.type === "change" && !errors[input.name]) return

        const message = fieldError(input)
        setErrors(previous => ({ ...previous, [input.name]: message }))
    }

    function validate(form) {
        const next = {}
        let firstInvalid
        for (const input of form.querySelectorAll("input")) {
            const message = fieldError(input)
            if (message) {
                next[input.name] = message
                firstInvalid ??= input
            }
        }
        setErrors(next)
        firstInvalid?.focus()
        return !firstInvalid
    }

    return { errors, checkField, validate }
}
