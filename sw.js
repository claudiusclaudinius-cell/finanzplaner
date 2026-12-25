/* Service Worker: legt die App auf dem Gerät ab, damit sie ohne Internet startet. Er lädt nur die eigenen vier Dateien und sieht keine Finanzdaten. */
const CACHE = 'finanzplaner-554bcf64d53a', FILES = ['./', 'manifest.webmanifest', 'symbol-180.png', 'symbol-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('finanzplaner-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request)).then(r => r || fetch(e.request)));
});
