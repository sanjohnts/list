import { Capacitor, registerPlugin } from '@capacitor/core'

// Talks to the Android app and the Mac app around this page. Does nothing in the browser.
const androidWidget = registerPlugin('WishlistWidget')
const bluetooth = registerPlugin('BluetoothSync')
const macApp = window.webkit?.messageHandlers?.wishlistWidget

// True inside the Android or Mac app, where the website's install button and
// offline saving are not needed.
export const isApp = Capacitor.isNativePlatform() || Boolean(macApp)

// The phone starts a Bluetooth sync; the Mac app waits for it.
export const canSyncWithMac = Capacitor.getPlatform() === 'android'
export const waitsForPhone = Boolean(macApp)

// Gives the home screen widget the latest list, and the Mac app the list to sync.
export function updateWidget(wishes, syncPayload) {
  // Photos are too big for the widget and it doesn't show them.
  const summary = wishes.map(({ text, done }) => ({ text, done }))
  if (macApp) {
    macApp.postMessage({ wishes: summary, sync: syncPayload })
  } else if (Capacitor.isNativePlatform()) {
    androidWidget.update({ wishes: summary }).catch((error) =>
      console.error('The home screen widget could not be updated', error),
    )
  }
}

// Finds the Mac over Bluetooth and returns its list. The connection stays open
// for sendToMac.
export async function fetchFromMac() {
  const { payload } = await bluetooth.fetch()
  return payload
}

// Sends the combined list back to the Mac and disconnects.
export async function sendToMac(payload) {
  await bluetooth.send({ payload })
}

export function stopSync() {
  bluetooth.disconnect().catch(() => {})
}
