import { useEffect, useRef, useState } from 'react'
import { Backdrop, BinderClip, Envelope } from './Art.jsx'
import WishItem from './WishItem.jsx'
import { CATEGORIES, getSeason, loadWishes, saveWishes } from './wishes.js'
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
  const [now, setNow] = useState(() => new Date())
  const titleRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (open) titleRef.current.focus()
  }, [open])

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

  return (
    <>
      <Backdrop />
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

          {saveFailed && (
            <p className="error" role="alert">
              Your last change couldn’t be saved. Browser storage is full or
              blocked. Try removing a photo.
            </p>
          )}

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
        </main>
      )}
    </>
  )
}

export default App
