const CACHE_NAME = '__CACHE_VERSION__';
const BASE_PATH = '__BASE_PATH__';
const INDEX_URL = `${BASE_PATH}index.html`;
const APP_SHELL = [
  BASE_PATH,
  INDEX_URL,
  `${BASE_PATH}manifest.json`,
  `${BASE_PATH}icon-192.png`,
  `${BASE_PATH}icon-512.png`,
  `${BASE_PATH}icon-maskable-512.png`,
  `${BASE_PATH}apple-touch-icon.png`,
];
const BUILT_ASSETS = __PRECACHE_ASSETS__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll([...APP_SHELL, ...BUILT_ASSETS]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests (including iOS Safari Home Screen launch): offline-first app shell
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(INDEX_URL)) || (await cache.match(BASE_PATH));
        const networkPromise = fetch(request)
          .then((res) => {
            const ct = res.headers.get('content-type') || '';
            if (res.ok && ct.includes('text/html')) {
              cache.put(INDEX_URL, res.clone());
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || Response.error();
      })
    );
    return;
  }

  // Static assets: cache-first with dynamic caching fallback
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      } catch {
        return cached || Response.error();
      }
    })
  );
});
