import { useEffect, useRef, useState } from 'react'
import Account from './Account.jsx'
import { BinderClip, Envelope } from './Art.jsx'
import InstallButton from './InstallButton.jsx'
import WishItem from './WishItem.jsx'
import { makePayload, mergePayload, samePayload } from './sync.js'
import { useAccount } from './useAccount.js'
import {
  canSyncWithMac,
  fetchFromMac,
  sendToMac,
  stopSync,
  updateWidget,
  waitsForPhone,
} from './widget.js'
import {
  CATEGORIES,
  downloadBackup,
  getSeason,
  loadDeleted,
  loadWishes,
  readBackup,
  saveDeleted,
  saveWishes,
} from './wishes.js'
import './App.css'

const FILTERS = [
  ['all', 'All'],
  ['open', 'Still wishing'],
  ['done', 'Came true'],
]

// When a wish last changed, so syncing can keep the newer version.
function timestamp() {
  return Date.now()
}

function countNew(added) {
  if (added === 0) return 'Nothing new.'
  return `${added} new ${added === 1 ? 'wish' : 'wishes'}.`
}

function App() {
  const [wishes, setWishes] = useState(loadWishes)
  const latestWishes = useRef(wishes)
  const deleted = useRef(loadDeleted())
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [category, setCategory] = useState('Get')
  const [filter, setFilter] = useState('all')
  const [removed, setRemoved] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState(
    waitsForPhone
      ? 'To sync with your phone, keep this app open and tap Sync with Mac on the phone.'
      : '',
  )
  const [now, setNow] = useState(() => new Date())
  const titleRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (open) titleRef.current.focus()
  }, [open])

  // Keeps the Android and Mac widgets showing the latest list, and gives the
  // Mac app the list to send when the phone syncs.
  useEffect(
    () => updateWidget(wishes, makePayload(wishes, deleted.current)),
    [wishes],
  )


  const season = getSeason(now)
  const visible = wishes
    .map((wish, index) => ({ wish, number: index + 1 }))
    .filter(({ wish }) => filter === 'all' || wish.done === (filter === 'done'))

  // Works from the latest list, so a slow photo cannot undo a newer change.
  function update(change) {
    const next = change(latestWishes.current)
    latestWishes.current = next
    setWishes(next)
    setSaveFailed(!saveWishes(next))
  }

  function addWish(event) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    const wish = {
      id: crypto.randomUUID(),
      text: trimmed,
      category,
      done: false,
      updatedAt: timestamp(),
    }
    update((list) => [...list, wish])
    setText('')
    setFilter('all')
  }

  function changeWish(id, changes) {
    update((list) =>
      list.map((wish) =>
        wish.id === id ? { ...wish, ...changes, updatedAt: timestamp() } : wish,
      ),
    )
  }

  // Remembers the deletion, so syncing deletes the wish on the other device too.
  function setDeleted(next) {
    deleted.current = next
    saveDeleted(next)
  }

  function removeWish(wish) {
    setRemoved({ wish, index: wishes.indexOf(wish) })
    setDeleted({ ...deleted.current, [wish.id]: timestamp() })
    update((list) => list.filter((other) => other.id !== wish.id))
  }

  function undoRemove() {
    const rest = { ...deleted.current }
    delete rest[removed.wish.id]
    setDeleted(rest)
    // Newer than the deletion, so it also comes back if the deletion was synced.
    const wish = { ...removed.wish, updatedAt: timestamp() }
    update((list) => list.toSpliced(removed.index, 0, wish))
    setRemoved(null)
  }

  // Throws when the payload isn't a wishlist.
  function applySync(payload) {
    const merged = mergePayload(latestWishes.current, deleted.current, payload)
    setDeleted(merged.deleted)
    update(() => merged.wishes)
    return merged
  }

  // The list to save in the Google account, or null when it is already there.
  function combineWithSaved(saved) {
    if (saved === null) return makePayload(latestWishes.current, deleted.current)
    const merged = mergePayload(latestWishes.current, deleted.current, saved)
    const next = makePayload(merged.wishes, merged.deleted)
    return samePayload(next, saved) ? null : next
  }

  // Leaves the list alone when the account has nothing new.
  function applySaved(saved) {
    const mine = makePayload(latestWishes.current, deleted.current)
    const merged = mergePayload(latestWishes.current, deleted.current, saved)
    if (!samePayload(makePayload(merged.wishes, merged.deleted), mine)) {
      applySync(saved)
    }
  }

  const account = useAccount(wishes, combineWithSaved, applySaved)

  // The Mac app calls this with the list the phone sent over Bluetooth.
  useEffect(() => {
    if (!waitsForPhone) return
    window.wishlistSync = {
      receive(payload) {
        const { added } = applySync(payload)
        setSyncMessage(`Synced with your phone. ${countNew(added)}`)
      },
    }
  })

  async function syncWithMac() {
    setSyncing(true)
    setSyncMessage('Looking for your Mac…')
    try {
      const { added } = applySync(await fetchFromMac())
      await sendToMac(makePayload(latestWishes.current, deleted.current))
      setFilter('all')
      setSyncMessage(`Synced with your Mac. ${countNew(added)}`)
    } catch (error) {
      stopSync()
      setSyncMessage(
        error?.message ||
          'Sync didn’t finish. Open New Year Wishlist on your Mac and try again.',
      )
    } finally {
      setSyncing(false)
    }
  }

  // Only adds wishes that are missing, so restoring never overwrites the list.
  async function restoreBackup(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      const saved = new Map(
        (await readBackup(file)).map((wish) => [wish.id, wish]),
      )
      for (const wish of latestWishes.current) saved.delete(wish.id)
      // Restored wishes count as new, so a sync doesn't delete them again.
      const restored = [...saved.values()].map((wish) => ({
        ...wish,
        updatedAt: timestamp(),
      }))
      if (restored.length > 0) update((list) => [...list, ...restored])
      setFilter('all')
      setBackupMessage(
        saved.size === 0
          ? 'Everything in that backup is already on your list.'
          : `Added ${saved.size} ${saved.size === 1 ? 'wish' : 'wishes'} from your backup.`,
      )
    } catch {
      setBackupMessage(
        'That file isn’t a wishlist backup. Choose a file named my-wishlist, ending in .json.',
      )
    }
  }

  return (
    <>
      <div className="backdrop" />
      <div className="topbar">
        {open ? (
          <button type="button" onClick={() => setOpen(false)}>
            Back to envelope
          </button>
        ) : (
          <span>New Year {season.year}</span>
        )}
        <span className="pill">{season.countdown}</span>
      </div>

      {!open ? (
        <main className="cover">
          <h1 className="visually-hidden">My New Year wishlist</h1>
          <button
            type="button"
            className="envelope-button"
            aria-label="Open my wishlist"
            onClick={() => setOpen(true)}
          >
            <Envelope
              note={
                wishes.length === 0
                  ? 'Tap to write your first wish'
                  : `Tap to open. ${wishes.length} ${wishes.length === 1 ? 'wish' : 'wishes'} inside`
              }
            />
          </button>
          <Account account={account} />
          <InstallButton />
        </main>
      ) : (
        <main className="sheet">
          <BinderClip />
          <header>
            <h1 ref={titleRef} tabIndex={-1}>
              My Wishlist
            </h1>
            <p className="edition">New Year {season.year} Edition</p>
          </header>

          {wishes.length > 0 && (
            <div className="filters" role="group" aria-label="Show wishes">
              {FILTERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <ul className="wishes">
            {visible.map(({ wish, number }) => (
              <WishItem
                key={wish.id}
                wish={wish}
                number={number}
                onChange={(changes) => changeWish(wish.id, changes)}
                onRemove={() => removeWish(wish)}
              />
            ))}
          </ul>
          {wishes.length > 0 && visible.length === 0 && (
            <p className="empty">
              {filter === 'done'
                ? 'Nothing has come true yet. Tick a wish when it does.'
                : 'No open wishes left. They all came true.'}
            </p>
          )}

          <div className="dock">
            <div role="status">
              {removed && (
                <div className="undo">
                  <span>Deleted “{removed.wish.text}”</span>
                  <button type="button" onClick={undoRemove}>
                    Undo
                  </button>
                  <button type="button" onClick={() => setRemoved(null)}>
                    Dismiss
                  </button>
                </div>
              )}
            </div>
            {saveFailed && (
              <p className="error" role="alert">
                Your last change couldn’t be saved. Browser storage is full or
                blocked. Try removing a photo.
              </p>
            )}
            <form className="add" onSubmit={addWish}>
              <label htmlFor="new-wish">
                ({String(wishes.length + 1).padStart(2, '0')}) I’m wishing for…
              </label>
              <div className="fields">
                <input
                  id="new-wish"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="A weekend by the sea"
                  maxLength={200}
                  autoComplete="off"
                />
                <select
                  aria-label="Kind of wish"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {CATEGORIES.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
                <button type="submit" className="primary" disabled={!text.trim()}>
                  Add wish
                </button>
              </div>
            </form>
          </div>

          <footer className="backup">
            {wishes.length > 0 && (
              <button type="button" onClick={() => downloadBackup(wishes)}>
                Download backup
              </button>
            )}
            <label className="photo-button">
              Restore backup
              <input
                type="file"
                accept=".json,application/json"
                className="visually-hidden"
                onChange={restoreBackup}
              />
            </label>
            <p role="status">{backupMessage}</p>
            {canSyncWithMac && (
              <button type="button" onClick={syncWithMac} disabled={syncing}>
                {syncing ? 'Syncing…' : 'Sync with Mac'}
              </button>
            )}
            <p role="status">{syncMessage}</p>
            <Account account={account} />
          </footer>
        </main>
      )}
    </>
  )
}

export default App
