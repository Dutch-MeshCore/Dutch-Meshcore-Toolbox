import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The shared DMC shell (vendored from EU-Meshcore-Analyzer/Branding, see src/shell/shell.lock.json), in the
// order its README asks for, then the toolbox's own styles.
import './shell/fonts.css'
import './shell/tokens.css'
// The toolbox's own DMC colours over the shell's industrial ones (dark and light); every colour token, nothing else.
import './styles/theme-dmc.css'
import './shell/base.css'
import './shell/shell.css'
import './styles/app.css'
import './styles/pages.css'
import './styles/globals.css'
import './styles/devices.css'
// Display preferences for accessibility (text size, motion, contrast, links): last, so it wins.
import './styles/a11y.css'
import 'leaflet/dist/leaflet.css'
import App from './App'

// index.html pins the browser's canvas to the chosen mode until the stylesheets arrive (no flash on
// reload). tokens.css sets color-scheme per theme from here on, so the inline value goes.
document.documentElement.style.removeProperty('color-scheme')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
