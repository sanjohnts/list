import { Capacitor, registerPlugin } from '@capacitor/core'

// Sends the list to the home screen widget of the Android app or the Mac app.
// Does nothing in the browser.
const androidWidget = registerPlugin('WishlistWidget')
const macWidget = window.webkit?.messageHandlers?.wishlistWidget

// True inside the Android or Mac app, where the website's install button and
// offline saving are not needed.
export const isApp = Capacitor.isNativePlatform() || Boolean(macWidget)

export function updateWidget(wishes) {
  // Photos are too big for the widget and it doesn't show them.
  const summary = wishes.map(({ text, done }) => ({ text, done }))
  if (macWidget) {
    macWidget.postMessage(summary)
  } else if (Capacitor.isNativePlatform()) {
    androidWidget.update({ wishes: summary }).catch((error) =>
      console.error('The home screen widget could not be updated', error),
    )
  }
}
