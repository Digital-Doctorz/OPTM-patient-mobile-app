// OPTM Patient App — service worker
// Purpose: make the web app installable (Android/desktop) and give a
// conservative offline shell. Deliberately network-first for navigations
// and same-origin GETs so a fresh deploy is never masked by a stale cache;
// only fonts and the two local videos use cache-first.
//
// Bump CACHE_VERSION on every deploy that changes cached assets.
const CACHE_VERSION = 'optm-v1';
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const STATIC_CACHE = `${CACHE_VERSION}-static`;

const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];
const STATIC_EXT = /\.(?:js|css|svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf)$/i;
const VIDEO_EXT = /\.(?:mp4|webm)$/i;
const FONT_HOST = /fonts\.(?:googleapis|gstatic)\.com/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
  );
  // Activate this version as soon as it is ready (no waiting for all tabs
  // to close) so a new deploy takes effect on the next load.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(CACHE_VERSION)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin API/auth traffic (Firebase, fonts auth, etc).
  const isSameOrigin = url.origin === self.location.origin;

  // Navigations: network-first, fall back to the cached app shell offline.
  // Range requests (video seeking) must bypass the cache untouched.
  if (request.mode === 'navigate' && isSameOrigin) {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match('/index.html')) || Response.error();
      })
    );
    return;
  }

  // Videos (range requests included): network-only, never cached.
  if (VIDEO_EXT.test(url.pathname)) return;

  // Same-origin static assets: network-first (so a new deploy's hashed
  // bundles are picked up immediately), fall back to cache when offline.
  if (isSameOrigin && STATIC_EXT.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Google Fonts (CSS + font files): cache-first so typography keeps working
  // offline; stale entries refresh on the next online visit.
  if (FONT_HOST.test(url.hostname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
  // Everything else (Firebase/Auth/OCR CDNs, etc.): default network handling.
});
