import { useEffect, useRef, useState } from 'react'
import { BinderClip, Envelope } from './Art.jsx'
import InstallButton from './InstallButton.jsx'
import WishItem from './WishItem.jsx'
import { updateWidget } from './widget.js'
import {
  CATEGORIES,
  downloadBackup,
  getSeason,
  loadWishes,
  readBackup,
  saveWishes,
} from './wishes.js'
import './App.css'

const FILTERS = [
  ['all', 'All'],
  ['open', 'Still wishing'],
  ['done', 'Came true'],
]

function App() {
  const [wishes, setWishes] = useState(loadWishes)
  const latestWishes = useRef(wishes)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [category, setCategory] = useState('Get')
  const [filter, setFilter] = useState('all')
  const [removed, setRemoved] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')
  const [now, setNow] = useState(() => new Date())
  const titleRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (open) titleRef.current.focus()
  }, [open])

  // Keeps the Android home screen widget showing the latest list.
  useEffect(() => updateWidget(wishes), [wishes])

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
    const wish = { id: crypto.randomUUID(), text: trimmed, category, done: false }
    update((list) => [...list, wish])
    setText('')
    setFilter('all')
  }

  function changeWish(id, changes) {
    update((list) =>
      list.map((wish) => (wish.id === id ? { ...wish, ...changes } : wish)),
    )
  }

  function removeWish(wish) {
    setRemoved({ wish, index: wishes.indexOf(wish) })
    update((list) => list.filter((other) => other.id !== wish.id))
  }

  function undoRemove() {
    update((list) => list.toSpliced(removed.index, 0, removed.wish))
    setRemoved(null)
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
      if (saved.size > 0) update((list) => [...list, ...saved.values()])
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
          </footer>
        </main>
      )}
    </>
  )
}

export default App
