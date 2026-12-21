export const CATEGORIES = ['Do', 'Get', 'Go', 'Learn', 'Other']

const STORAGE_KEY = 'newyear-wishes'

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
