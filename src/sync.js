import { cleanWishes } from './wishes.js'

// Deleted wishes are remembered this long, so an old device can't bring them back.
const KEEP_DELETED_FOR = 400 * 86_400_000

// What one device sends the other. Photos stay on the device they were added on:
// they are too big to send over Bluetooth.
export function makePayload(wishes, deleted) {
  return JSON.stringify({
    wishes: wishes.map(({ id, text, category, done, updatedAt }) => ({
      id,
      text,
      category,
      done,
      updatedAt,
    })),
    deleted,
  })
}

// Whether two payloads hold the same list, whatever order the wishes are in.
export function samePayload(a, b) {
  const normalize = (payload) => {
    const { wishes, deleted } = JSON.parse(payload)
    return JSON.stringify([
      wishes.map((wish) => JSON.stringify(wish)).sort(),
      Object.entries(deleted ?? {}).sort(([x], [y]) => (x < y ? -1 : 1)),
    ])
  }
  return normalize(a) === normalize(b)
}

// Combines this device's list with the other device's. Both devices end up with
// the same list: the newer edit of a wish wins, and a wish deleted on either
// device is deleted, unless it was edited after that.
// Throws when the payload isn't a wishlist.
export function mergePayload(localWishes, localDeleted, payload) {
  const remote = JSON.parse(payload)
  const remoteWishes = cleanWishes(remote.wishes)

  const deleted = { ...localDeleted }
  for (const [id, time] of Object.entries(remote.deleted ?? {})) {
    if (typeof time === 'number' && !(deleted[id] >= time)) deleted[id] = time
  }

  const latest = new Map(localWishes.map((wish) => [wish.id, wish]))
  for (const wish of remoteWishes) {
    const mine = latest.get(wish.id)
    if (!mine) {
      latest.set(wish.id, wish)
    } else if ((wish.updatedAt ?? 0) > (mine.updatedAt ?? 0)) {
      latest.set(wish.id, { ...wish, ...(mine.photo && { photo: mine.photo }) })
    }
  }

  // This device's order first, then wishes that are new to it.
  const wishes = []
  for (const [id, wish] of latest) {
    if (deleted[id] >= (wish.updatedAt ?? 0)) continue
    delete deleted[id]
    wishes.push(wish)
  }

  const cutoff = Date.now() - KEEP_DELETED_FOR
  for (const [id, time] of Object.entries(deleted)) {
    if (time < cutoff) delete deleted[id]
  }

  const known = new Set(localWishes.map((wish) => wish.id))
  const added = wishes.filter((wish) => !known.has(wish.id)).length
  return { wishes, deleted, added }
}
