// Lets the installed app open offline. Always prefers fresh files when online.
const CACHE = 'wishlist'

async function saveApp() {
  const cache = await caches.open(CACHE)
  const page = await fetch('./', { cache: 'reload' })
  await cache.put('./', page.clone())
  const html = await page.text()
  const files = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(
    ([, path]) => new URL(path, self.registration.scope).href,
  )
  await cache.addAll(files)
  // Fonts are only mentioned inside the stylesheet.
  for (const file of files.filter((url) => url.endsWith('.css'))) {
    const css = await (await cache.match(file)).text()
    const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)/g)]
    await cache.addAll(fonts.map(([, path]) => new URL(path, file).href))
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
