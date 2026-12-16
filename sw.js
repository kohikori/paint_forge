// Paint Forge service worker: lets the installed app open offline.
//
// Strategy: network first, cache as fallback. When you're online you always get the
// newest files from GitHub (checked with the server, never a stale browser copy);
// when you're offline the last good copy is used. Bumping VERSION is no longer needed
// for updates to show up, but it does clear out old cached files.
const VERSION = 'paint-forge-2.5'; // keep in step with APP_VERSION in app.js

const FILES = [
  './',
  './index.html',
  './styles.css',
  './paints.js',
  './app.js',
  './cinzel.woff2',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './jspdf.umd.min.js',
  './cinzel.ttf'
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache so we never store an outdated copy.
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(
        FILES.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then(
          (hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
        )
      )
  );
});
