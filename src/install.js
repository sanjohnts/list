import { Capacitor } from '@capacitor/core'

// The browser can offer installation before React starts, so listen right away.
let installPrompt = null
let installed =
  Capacitor.isNativePlatform() ||
  window.matchMedia('(display-mode: standalone)').matches ||
  navigator.standalone === true
const listeners = new Set()

function notify() {
  listeners.forEach((listener) => listener())
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event
  notify()
})

window.addEventListener('appinstalled', () => {
  installPrompt = null
  installed = true
  notify()
})

export const getInstallPrompt = () => installPrompt
export const isInstalled = () => installed

// Each browser prompt can only be shown once.
export function clearPrompt() {
  installPrompt = null
  notify()
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
