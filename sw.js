const CACHE_NAME = 'myrmex-app-v14';
const ASSETS = [
  './index.html',
  './home.html',
  './clients.html',
  './team.html',
  './tools.html',
  './quotes.html',
  './invoices.html',
  './reports.html',
  './hub.js',
  './clientpick.js',
  './pdfsave.js',
  './vendor-html2canvas.js',
  './vendor-jspdf.js',
  './checklist.html',
  './warranties.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((a) => cache.add(a).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first: always try to fetch the latest version when online.
// Only fall back to the cached copy if the network request fails (offline).
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response && response.status === 200) {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
