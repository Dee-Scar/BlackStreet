import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import { fitToScreen } from './lib/fit'
import App from './App.tsx'
import { LIVE } from './lib/env'

fitToScreen()
if (LIVE) void import('./store/live').then((m) => m.startLiveSync())
if (LIVE) void import('./data/markets').then((m) => m.loadMarkets())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
