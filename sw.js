// Offline support. The app's own files are served from the cache and refreshed
// in the background, so the app opens instantly and works with no connection.
// Changes show up on the next launch after they are fetched. Bump VERSION to
// force everyone onto new files at once.
const VERSION = 'v2';
const CACHE = `fitness-${VERSION}`;
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/app.js', 'js/plan.js', 'js/store.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/icon.svg',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('fitness-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fonts: cache first, they never change.
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  // App files: answer from the cache, refresh it from the network.
  const key = req.mode === 'navigate' ? 'index.html' : req;
  const cache = caches.open(CACHE);
  const fresh = cache.then(c => fetch(req).then(res => {
    if (res.ok) return c.put(key, res.clone()).then(() => res);
    return res;
  }));
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(cache.then(c => c.match(key)).then(hit => hit || fresh));
});
