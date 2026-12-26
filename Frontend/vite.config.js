import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createRequire } from 'node:module'
import { samples } from './src/features/landing/samples.js'

// Run the dependency-free matcher in Node. Only fictional results reach the browser.
const { compareResumeVersions } = createRequire(import.meta.url)('../Backend/src/services/comparison.service.js')
const comparisons = Object.fromEntries(samples.map(sample => [sample.role, compareResumeVersions(sample)]))

export default defineConfig(({ mode, command }) => {
  const define = {
    'import.meta.env.SAMPLE_COMPARISONS': JSON.stringify(comparisons),
    'import.meta.env.VITE_API_URL': JSON.stringify('/')
  }
  if (command === 'build') return { plugins: [react()], define }
  const env = loadEnv(mode, process.cwd(), 'VITE_API_URL')
  const value = env.VITE_API_URL ?? 'http://localhost:3000'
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
    define: { ...define, 'import.meta.env.VITE_API_URL': JSON.stringify(url.origin) }
  }
})
