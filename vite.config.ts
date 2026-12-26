import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Each build gets its own version stamp, so the app can tell when
// Vercel has new screens and show the "New changes added" note.
const buildId = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || `local-${Date.now()}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: { __BUILD_ID__: JSON.stringify(buildId) },
})
