import { useState, useSyncExternalStore } from 'react'
import { getInstallPrompt, isInstalled, subscribe, clearPrompt } from './install.js'

function InstallButton() {
  const prompt = useSyncExternalStore(subscribe, getInstallPrompt)
  const installed = useSyncExternalStore(subscribe, isInstalled)
  const [showHelp, setShowHelp] = useState(false)

  if (installed) return null

  function install() {
    if (prompt) {
      prompt.prompt()
      clearPrompt()
    } else {
      setShowHelp(!showHelp)
    }
  }

  return (
    <div className="install">
      <button type="button" className="pill" onClick={install}>
        Install app
      </button>
      <div role="status">
        {showHelp && !prompt && (
          <ul>
            <li>Chrome or Edge: open the browser menu and look for Install.</li>
            <li>Safari on Mac: choose File, then Add to Dock.</li>
            <li>iPhone or iPad: tap Share, then Add to Home Screen.</li>
          </ul>
        )}
      </div>
    </div>
  )
}

export default InstallButton
