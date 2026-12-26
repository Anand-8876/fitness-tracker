// Offline support. Pages: network first, falling back to the cached copy.
// Built files (hashed names), fonts and images: cache first, filled as they load.
const CACHE = 'fitplan-v3'
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/iron.webp', '/barlow.woff2', '/barlow-semibold.woff2', '/barlow-condensed.woff2']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(SHELL)
      const html = await (await cache.match('/')).text()
      const built = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll([...new Set(built)])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      if (req.mode === 'navigate') {
        try {
          const fresh = await fetch(req)
          if (fresh.ok) cache.put('/', fresh.clone())
          return fresh
        } catch {
          return (await cache.match('/')) || Response.error()
        }
      }
      const hit = await cache.match(req)
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok && (url.pathname.startsWith('/assets/') || /\.(woff2|png|svg|webp)$/.test(url.pathname))) cache.put(req, res.clone())
      return res
    })(),
  )
})
