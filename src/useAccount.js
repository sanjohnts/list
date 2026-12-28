import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { isApp } from './widget.js'

// Which account this device's list was last synced with.
const ACCOUNT_KEY = 'newyear-account'

function describe(error) {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return ''
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'
    case 'auth/network-request-failed':
      return 'You seem to be offline. Connect to the internet and try again.'
    default:
      return 'Signing in didn’t work. Please try again.'
  }
}

// Optional Google sign-in that keeps the list in sync between devices.
// `combine` and `applySync` are described in cloud.js and App.jsx.
export function useAccount(wishes, combine, applySync) {
  const [cloud, setCloud] = useState(null)
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState('')
  const running = useRef(false)
  const again = useRef(false)

  // Loaded before the button is tapped: Safari blocks the Google window if it
  // opens after a download. Google doesn't allow sign-in inside the Android and
  // Mac apps.
  useEffect(() => {
    if (isApp) return
    let stop = () => {}
    let cancelled = false
    import('./cloud.js')
      .then((loaded) => {
        if (cancelled) return
        stop = loaded.watchUser((next) => {
          setCloud(loaded)
          setUser(next)
        })
      })
      .catch((error) => console.error('Sign-in is unavailable', error))
    return () => {
      cancelled = true
      stop()
    }
  }, [])

  // Asks before mixing one person's wishes into another person's account.
  function mayUse(uid) {
    const last = localStorage.getItem(ACCOUNT_KEY)
    if (last && last !== uid && wishes.length > 0) {
      const mix = window.confirm(
        'The wishes on this device were synced with a different Google account. Add them to this account too?',
      )
      if (!mix) return false
    }
    localStorage.setItem(ACCOUNT_KEY, uid)
    return true
  }

  const sync = useEffectEvent(async () => {
    if (running.current) {
      again.current = true
      return
    }
    running.current = true
    try {
      do {
        again.current = false
        const uid = cloud?.currentUid()
        if (!uid) return
        if (!mayUse(uid)) {
          await cloud.logOut()
          setMessage('Signed out. Nothing was added to that account.')
          return
        }
        setMessage('Syncing…')
        const saved = await cloud.exchange(uid, combine)
        // The person may have signed out or switched account meanwhile.
        if (cloud.currentUid() !== uid) {
          again.current = true
          continue
        }
        if (saved !== null) applySync(saved)
        setMessage('Synced with your Google account.')
      } while (again.current)
    } catch (error) {
      console.error('Sync failed', error)
      setMessage(
        'Couldn’t sync. Your wishes are safe on this device and will sync next time.',
      )
    } finally {
      running.current = false
    }
  })

  // Soon after signing in and after every change.
  useEffect(() => {
    if (!user) return
    const timer = setTimeout(sync, 600)
    return () => clearTimeout(timer)
  }, [user, wishes])

  // Picks up changes from other devices when the app is opened again.
  useEffect(() => {
    if (!user) return
    const onVisible = () => document.visibilityState === 'visible' && sync()
    const onOnline = () => sync()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [user])

  async function logIn() {
    setMessage('')
    try {
      await cloud.logIn()
    } catch (error) {
      console.error('Sign-in failed', error)
      setMessage(describe(error))
    }
  }

  async function logOut() {
    await cloud.logOut()
    setMessage('Signed out. Your wishes are still on this device.')
  }

  return { ready: cloud !== null, user, message, logIn, logOut }
}
