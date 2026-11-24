const CACHE_NAME = 'seen.ly-cache-v6';
const CORE_ASSETS = ['/', '/manifest.json', '/favicon.ico', '/logo192.png', '/logo512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => Promise.resolve())
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  const isApiRequest = requestUrl.pathname.startsWith('/api/') || requestUrl.pathname.startsWith('/stats/');

  // Never cache API/stats responses; always hit network.
  if (isApiRequest) {
    event.respondWith(fetch(event.request));
    return;
  }

  const isNavigation = event.request.mode === 'navigate';

  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.ok && requestUrl.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      });
    })
  );
});

// ─── Chat Message Notifications ───────────────────────────────────

// Handle notification click → navigate to chat
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a tab is already open, focus it and navigate to messages
      for (const client of clientList) {
        if (client.url.includes(self.location.origin)) {
          client.focus();
          client.postMessage({ type: 'NAVIGATE_TO_CHAT', chatId: event.notification.data?.chatId });
          return;
        }
      }
      // Otherwise open a new tab
      return self.clients.openWindow('/?tab=messages');
    })
  );
});

// Handle push events (for future server-side push)
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Seen.Ly';
  const options = {
    body: data.body || 'You have a new message!',
    icon: '/logo192.png',
    badge: '/logo192.png',
    vibrate: [200, 100, 200],
    tag: 'seenly-chat-' + (data.chatId || 'general'),
    renotify: true,
    data: { chatId: data.chatId, url: '/?tab=messages' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Listen for messages from the main thread (to show notifications)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, body, chatId } = event.data;
    self.registration.showNotification(title || 'Seen.Ly', {
      body: body || 'New message received',
      icon: '/logo192.png',
      badge: '/logo192.png',
      vibrate: [200, 100, 200],
      tag: 'seenly-chat-' + (chatId || 'general'),
      renotify: true,
      data: { chatId, url: '/?tab=messages' }
    });
  }
});
