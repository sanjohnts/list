import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Only in the finished website: saved files would get in the way while developing,
// and the Android app already has its files on the phone.
if (
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform() &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .catch((error) => console.error('Offline support is unavailable', error))
}

// Ask the phone not to clear the installed app's wishes when space runs low.
if (window.matchMedia('(display-mode: standalone)').matches) {
  navigator.storage?.persist?.()
}
