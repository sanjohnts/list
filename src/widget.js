import { Capacitor, registerPlugin } from '@capacitor/core'

// The Android app's home screen widget. Does nothing in the browser.
const WishlistWidget = registerPlugin('WishlistWidget')

export function updateWidget(wishes) {
  if (!Capacitor.isNativePlatform()) return
  // Photos are too big for the widget and it doesn't show them.
  const summary = wishes.map(({ text, done }) => ({ text, done }))
  WishlistWidget.update({ wishes: summary }).catch((error) =>
    console.error('The home screen widget could not be updated', error),
  )
}
