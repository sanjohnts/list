import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isApp } from './widget.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Only in the finished website: saved files would get in the way while developing,
// and the Android and Mac apps already have their files on the device.
if (import.meta.env.PROD && !isApp && 'serviceWorker' in navigator) {
  // Saving the files for offline use waits, so it doesn't slow down the first visit.
  setTimeout(() => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch((error) => console.error('Offline support is unavailable', error))
  }, 3000)
}

// Ask the phone not to clear the installed app's wishes when space runs low.
if (window.matchMedia('(display-mode: standalone)').matches) {
  navigator.storage?.persist?.()
}
