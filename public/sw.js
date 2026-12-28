// Lets the installed app open offline. Always prefers fresh files when online.
const CACHE = 'wishlist'

async function saveApp() {
  const cache = await caches.open(CACHE)
  const page = await fetch('./', { cache: 'reload' })
  await cache.put('./', page.clone())
  const html = await page.text()
  const links = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(
    ([, path]) => new URL(path, self.registration.scope).href,
  )
  // addAll fails if the same file is listed twice.
  const files = [...new Set(links)]
  await cache.addAll(files)
  // Pictures and the sign-in code used by the app are only mentioned inside the script.
  for (const file of files.filter((url) => url.endsWith('.js'))) {
    const script = await (await cache.match(file)).text()
    const pictures = script.match(/assets\/[\w.-]+\.(?:webp|jpg|png|js)/g) ?? []
    await cache.addAll(
      pictures.map((path) => new URL(path, self.registration.scope).href),
    )
  }
  // Fonts and the background are only mentioned inside the stylesheet.
  for (const file of files.filter((url) => url.endsWith('.css'))) {
    const css = await (await cache.match(file)).text()
    const assets = [...css.matchAll(/url\(["']?(?!data:)([^"')]+)/g)]
    await cache.addAll(assets.map(([, path]) => new URL(path, file).href))
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(saveApp())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
    return
  }
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          event.waitUntil(
            caches.open(CACHE).then((cache) => cache.put(request, copy)),
          )
        }
        return response
      })
      .catch(async () => {
        const saved = await caches.match(request)
        if (saved) return saved
        if (request.mode === 'navigate') {
          return (await caches.match('./')) ?? Response.error()
        }
        return Response.error()
      }),
  )
})
