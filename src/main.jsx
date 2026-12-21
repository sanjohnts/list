import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Only in the finished build: saved files would get in the way while developing.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .catch((error) => console.error('Offline support is unavailable', error))
}

// Ask the phone not to clear the installed app's wishes when space runs low.
if (window.matchMedia('(display-mode: standalone)').matches) {
  navigator.storage?.persist?.()
}
