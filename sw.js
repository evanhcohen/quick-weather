// Opens the page instantly from the phone, then updates the saved copy for next time.
// Forecast data is stored by app.js, so weather.gov requests are left alone here.
const CACHE = 'quick-weather';
const FILES = [
  './', 'style.css', 'app.js', 'forecast.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png',
];

async function update(request) {
  const response = await fetch(request, { cache: 'no-cache' });
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(Promise.all(FILES.map((file) => update(new URL(file, self.location).href)))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  url.search = '';
  const fresh = update(url.href);
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(caches.match(url.href).then((saved) => saved ?? fresh));
});
