import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_API_URL')
  const local = command === 'serve' && mode === 'development'
  const value = env.VITE_API_URL ?? (local ? 'http://localhost:3000' : '')
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('Set VITE_API_URL to the backend origin, such as https://api.example.com.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('VITE_API_URL must be an HTTP(S) origin without credentials, path, query or fragment.')
  }

  return {
    plugins: [react()],
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(url.origin) }
  }
})
