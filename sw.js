const cacheName = 'ndls-dispatch-v32';
const shell = ['./', './index.html', './certificate-qr.js', './certificate-verification.js', './tutorial-en-narrated.mp4', './tutorial-hi-narrated.mp4', './advanced-v10.js', './assessment-v2.js', './learning-v3.js', './rail-3d-v5.js', './station-fonts.css', './manifest.webmanifest', './icon.svg', './announcements/journey-hi.js', './announcements/journey-en.js', './announcements/bilingual-hi-number.js', './announcements/bilingual-hi-arrival.js', './announcements/bilingual-hi-departure.js', './announcements/bilingual-en-number.js', './announcements/bilingual-en-arrival.js', './announcements/bilingual-en-departure.js'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('ndls-dispatch-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match('./index.html'))));
    return;
  }
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request)) || fetch(request)));
});
