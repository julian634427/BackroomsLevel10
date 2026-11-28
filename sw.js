// Service Worker para LEVEL 0: REWIRE (App instalable + Offline + Auto-actualización)
const CACHE_NAME = 'level0-rewire-cache-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './iconos/icono-192.png',
  './iconos/icono-512.png',
];

// Al instalar, guarda el juego y sus iconos para que funcione sin internet
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Al activar, limpia cachés viejas y toma control inmediato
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

// Estrategia Network-First con respaldo Offline automático:
// - Si HAY internet: baja siempre la versión más reciente de GitHub y actualiza la caché sola.
// - Si NO hay internet: abre inmediatamente la última versión guardada en el celular.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Sin conexión y sin versión guardada.', { status: 503 });
        })
      )
  );
});
