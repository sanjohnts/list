import { useState } from 'react'
import { Picture } from './Art.jsx'
import { CATEGORIES, shrinkPhoto } from './wishes.js'

function WishItem({ wish, number, onChange, onRemove }) {
  const [draft, setDraft] = useState(null)
  const [photoFailed, setPhotoFailed] = useState(false)

  function save(event) {
    event.preventDefault()
    const text = draft.text.trim()
    if (!text) return
    onChange({ text, category: draft.category })
    setDraft(null)
  }

  async function addPhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      onChange({ photo: await shrinkPhoto(file) })
      setPhotoFailed(false)
    } catch {
      setPhotoFailed(true)
    }
  }

  if (draft) {
    return (
      <li>
        <form
          className="fields"
          onSubmit={save}
          onKeyDown={(event) => event.key === 'Escape' && setDraft(null)}
        >
          <input
            aria-label="Wish"
            autoFocus
            value={draft.text}
            maxLength={200}
            onChange={(event) => setDraft({ ...draft, text: event.target.value })}
          />
          <select
            aria-label="Kind of wish"
            value={draft.category}
            onChange={(event) =>
              setDraft({ ...draft, category: event.target.value })
            }
          >
            {CATEGORIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <button type="submit" className="primary" disabled={!draft.text.trim()}>
            Save
          </button>
          <button type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </form>
      </li>
    )
  }

  return (
    <li className={wish.done ? 'done' : undefined}>
      <div className="wish-main">
        <label className="wish-label">
          <input
            type="checkbox"
            checked={wish.done}
            onChange={(event) => onChange({ done: event.target.checked })}
          />
          <span>({String(number).padStart(2, '0')})</span>
          <span className="wish-text">{wish.text}</span>
        </label>
        <div className="wish-actions">
          <button
            type="button"
            aria-label={`Edit ${wish.text}`}
            onClick={() =>
              setDraft({ text: wish.text, category: wish.category })
            }
          >
            Edit
          </button>
          {wish.photo ? (
            <button
              type="button"
              aria-label={`Remove photo from ${wish.text}`}
              onClick={() => onChange({ photo: undefined })}
            >
              Remove photo
            </button>
          ) : (
            <label className="photo-button">
              Add photo
              <input
                type="file"
                accept="image/*"
                className="visually-hidden"
                aria-label={`Add photo to ${wish.text}`}
                onChange={addPhoto}
              />
            </label>
          )}
          <button
            type="button"
            aria-label={`Delete ${wish.text}`}
            onClick={onRemove}
          >
            Delete
          </button>
        </div>
        {photoFailed && (
          <p className="error" role="alert">
            That file couldn’t be opened as a photo. Try a JPG or PNG.
          </p>
        )}
      </div>
      {wish.photo ? (
        <img className="picture" src={wish.photo} alt="" />
      ) : (
        <Picture category={wish.category} />
      )}
    </li>
  )
}

export default WishItem
