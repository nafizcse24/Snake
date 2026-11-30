const CACHE_NAME = 'snake-game-v3';
const ASSETS_TO_CACHE = [
  './Font/PoetsenOne-Regular.ttf',
  './Sound/eat.mp3',
  './Sound/gameover.mp3',
  './Graphics/apple.png',
  './Graphics/body_bl.png',
  './Graphics/body_br.png',
  './Graphics/body_horizontal.png',
  './Graphics/body_tl.png',
  './Graphics/body_tr.png',
  './Graphics/body_vertical.png',
  './Graphics/head_down.png',
  './Graphics/head_left.png',
  './Graphics/head_right.png',
  './Graphics/head_up.png',
  './Graphics/tail_down.png',
  './Graphics/tail_left.png',
  './Graphics/tail_right.png',
  './Graphics/tail_up.png',
  './Graphics/icon-192.png',
  './Graphics/icon-512.png',
  './Targets/aninda.jpg',
  './Targets/firoz.jpg',
  './Targets/moula.jpg',
  './Targets/sami.jpg',
  './Targets/shakib.jpg',
  './Targets/special_dot.jpg',
  './special_dot/special_dot.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(ASSETS_TO_CACHE.map((url) => cache.add(url)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Network-first for HTML / JS / CSS so Vercel updates apply immediately
  if (event.request.mode === 'navigate' || event.request.destination === 'script' || event.request.destination === 'style') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          return networkResponse;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for static media assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
