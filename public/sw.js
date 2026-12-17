/* Tiigla · service worker minimal (V3)
   - rend l'application installable
   - affiche une page claire en l'absence de connexion
   - ne met JAMAIS en cache les données de l'atelier (confidentialité)
   - affiche les notifications push (V7) */
const CACHE = 'tigla-shell-v2';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll([OFFLINE_URL, '/logo-mark.svg']))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
  }
});

/* Notifications push : rappels de livraison, essayages, soldes */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { titre: 'Tiigla', message: event.data ? event.data.text() : '' }; }
  event.waitUntil(
    self.registration.showNotification(d.titre || 'Tiigla', {
      body: d.message || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag || undefined,
      data: { url: d.url || '/notifications' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) {
        if ('focus' in f) { if ('navigate' in f) f.navigate(url); return f.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});
