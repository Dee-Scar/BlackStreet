import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import { fitToScreen } from './lib/fit'
import App from './App.tsx'

import { LIVE } from './lib/env'

// A new deploy replaced the files this tab was using: reload once to pick up the new version.
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('bs-reloaded')) return
  e.preventDefault()
  sessionStorage.setItem('bs-reloaded', '1')
  location.reload()
})

fitToScreen()
if (LIVE) void import('./store/live').then((m) => m.startLiveSync())
if (LIVE) void import('./data/markets').then((m) => m.loadMarkets())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
