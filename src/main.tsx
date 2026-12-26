// The starting point. It finds the empty <div id="root"> in index.html
// and draws the whole app inside it.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { Capacitor } from '@capacitor/core'

// On a computer, register the service worker so the browser offers "Install app"
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter lets the app switch between screens */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
