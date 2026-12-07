import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
// Outfit wird lokal ausgeliefert (kein Request an Google Fonts).
import '@fontsource/outfit/300.css'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/outfit/700.css'
import '@fontsource/outfit/800.css'
import './index.css'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Mount-Punkt fehlt: index.html braucht ein Element mit id="root".')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
