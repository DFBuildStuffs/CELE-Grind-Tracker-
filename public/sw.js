const CACHE_NAME = 'cele-grind-v6';
const ASSETS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Purge all old caches
          return caches.delete(key);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;

  const url = new URL(event.request.url);

  // CRITICAL: Never intercept or cache ES modules, source files, Vite internals, or API calls
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.mjs') ||
    url.search.includes('?v=') ||
    url.search.includes('?t=') ||
    url.search.includes('import')
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        // Fetch in background to refresh static assets
        fetch(event.request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
          })
          .catch(() => {});
        return cached;
      }

      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match('/');
        }
      });
    })
  );
});

// Push notification event listener (for background Web Push on tablet/mobile/desktop)
self.addEventListener('push', (event) => {
  let data = {
    title: 'CELE Study Alert 🔔',
    body: 'Time for your Civil Engineering Licensure Exam grind!',
    tag: 'cele-push-alert',
    id: 'push-' + Date.now(),
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/assets/icon.svg',
    badge: '/assets/icon.svg',
    tag: data.tag || 'cele-reminder',
    renotify: true,
    vibrate: [200, 100, 200, 100, 200],
    data: {
      id: data.id || 'push-' + Date.now(),
      timestamp: Date.now(),
      url: data.url || '/',
    },
    actions: [
      { action: 'mark-read', title: '✓ Mark as Read' },
      { action: 'open-app', title: 'Open CELE App' },
    ],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Tablet System Notification Click Handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const notifId = notifData.id;
  const action = event.action;

  if (action === 'mark-read') {
    // User clicked "Mark as Read" right in tablet's notification shade / tray
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: 'CELE_NOTIFICATION_MARK_READ',
            id: notifId,
          });
        });
      })
    );
  } else {
    // User clicked notification body or 'open-app' action
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.postMessage({
              type: 'CELE_NOTIFICATION_MARK_READ',
              id: notifId,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow('/');
        }
      })
    );
  }
});

// Handle messages from the client (e.g. triggering notifications or skip waiting)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    if (self.registration && self.registration.showNotification) {
      event.waitUntil(
        self.registration.showNotification(title, options).catch((err) => {
          console.warn('SW message showNotification error:', err);
        })
      );
    }
  } else if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

