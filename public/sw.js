// Opens the app from the files saved on the device, so it starts at once and works
// offline. A new version is saved in the background and shows the next time it opens.
const CACHE = 'wishlist'

// Files in assets/ get a new name whenever they change, so a saved one is never old.
const isAsset = (url) => url.startsWith(`${self.registration.scope}assets/`)

async function saveFiles(cache, urls) {
  await Promise.all(
    [...new Set(urls)].map(async (url) => {
      if (isAsset(url) && (await cache.match(url))) return
      await cache.add(url)
    }),
  )
}

async function saveApp(page) {
  const cache = await caches.open(CACHE)
  const html = await page.clone().text()
  const files = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(
    ([, path]) => new URL(path, self.registration.scope).href,
  )
  await saveFiles(cache, files)
  // Pictures and the sign-in code used by the app are only mentioned inside the script.
  for (const file of files.filter((url) => url.endsWith('.js'))) {
    const script = await (await cache.match(file)).text()
    const paths = script.match(/assets\/[\w.-]+\.(?:webp|jpg|png|js)/g) ?? []
    await saveFiles(
      cache,
      paths.map((path) => new URL(path, self.registration.scope).href),
    )
  }
  // Fonts and the background are only mentioned inside the stylesheet.
  for (const file of files.filter((url) => url.endsWith('.css'))) {
    const css = await (await cache.match(file)).text()
    const paths = [...css.matchAll(/url\(["']?(?!data:)([^"')]+)/g)]
    await saveFiles(
      cache,
      paths.map(([, path]) => new URL(path, file).href),
    )
  }
  // Last, so the saved page never points to files that aren't saved yet.
  await cache.put('./', page)
}

async function fetchPage() {
  const page = await fetch('./', { cache: 'no-cache' })
  if (!page.ok) throw new Error(`The page answered ${page.status}`)
  return page
}

async function updateApp(saved) {
  try {
    const page = await fetchPage()
    if ((await page.clone().text()) !== (await saved.text())) await saveApp(page)
  } catch {
    // Offline or interrupted: the saved version keeps working.
  }
}

async function openPage(event) {
  const saved = await caches.match('./')
  if (!saved) return fetch(event.request)
  event.waitUntil(updateApp(saved.clone()))
  return saved
}

async function openAsset(request) {
  const saved = await caches.match(request)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(fetchPage().then(saveApp))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
    return
  }
  if (request.mode === 'navigate') {
    event.respondWith(openPage(event))
  } else if (isAsset(request.url)) {
    event.respondWith(openAsset(request))
  } else {
    // Icons and the manifest: fresh when online, saved when offline.
    event.respondWith(
      fetch(request).catch(
        async () => (await caches.match(request)) ?? Response.error(),
      ),
    )
  }
})
