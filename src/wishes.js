export const CATEGORIES = ['Do', 'Get', 'Go', 'Home', 'Learn', 'Other']

const STORAGE_KEY = 'newyear-wishes'
// When each deleted wish was deleted, so a sync can delete it on the other device too.
const DELETED_KEY = 'newyear-deleted'

export function loadWishes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

// Returns false when the browser refuses to store the data.
export function saveWishes(wishes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes))
    return true
  } catch {
    return false
  }
}

export function loadDeleted() {
  try {
    const saved = JSON.parse(localStorage.getItem(DELETED_KEY))
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  } catch {
    return {}
  }
}

export function saveDeleted(deleted) {
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify(deleted))
  } catch {
    // Only sync loses out: a deleted wish could come back from the other device.
  }
}

export function downloadBackup(wishes) {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
  const file = new Blob([JSON.stringify({ wishes }, null, 2)], {
    type: 'application/json',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `my-wishlist-${date}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

// Throws when the file is not a wishlist backup.
export async function readBackup(file) {
  return cleanWishes(JSON.parse(await file.text()).wishes)
}

// Checks wishes from a backup or another device. Throws when they aren't wishes.
export function cleanWishes(wishes) {
  const valid = wishes.every(
    (wish) => typeof wish.id === 'string' && typeof wish.text === 'string',
  )
  if (!valid) throw new Error('Not a wishlist')
  return wishes.map(({ id, text, category, done, photo, updatedAt }) => ({
    id,
    text,
    category: CATEGORIES.includes(category) ? category : 'Other',
    done: done === true,
    ...(typeof photo === 'string' &&
      photo.startsWith('data:image/') && { photo }),
    ...(typeof updatedAt === 'number' && { updatedAt }),
  }))
}

// Browser storage is small, so photos are kept at thumbnail size.
export async function shrinkPhoto(file) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 320 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const context = canvas.getContext('2d')
  // JPEG has no transparency, so cut-out images need a white background.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

// July to December looks ahead to next year; January to June is about this one.
export function getSeason(now) {
  const thisYear = now.getFullYear()
  if (now.getMonth() < 6) {
    return { year: thisYear, countdown: `Happy ${thisYear}!` }
  }
  const today = Date.UTC(thisYear, now.getMonth(), now.getDate())
  const days = Math.round((Date.UTC(thisYear + 1, 0, 1) - today) / 86_400_000)
  return {
    year: thisYear + 1,
    countdown: `${days} ${days === 1 ? 'day' : 'days'} to go`,
  }
}
