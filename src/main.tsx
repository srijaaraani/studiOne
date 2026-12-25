// The starting point. It finds the empty <div id="root"> in index.html
// and draws the whole app inside it.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter lets the app switch between screens */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
