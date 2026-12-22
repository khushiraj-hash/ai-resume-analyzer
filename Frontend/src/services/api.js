import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
})

export function rateLimitMessage(response) {
    const seconds = Number(response.headers?.["retry-after"])
    if (!Number.isFinite(seconds) || seconds <= 0) return "Too many requests. Please try again later."

    const minutes = Math.ceil(seconds / 60)
    return `Too many requests. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`
}

export default api
