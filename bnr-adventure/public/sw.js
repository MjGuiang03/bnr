// Service worker for every visitor (registered by src/frontend/lib/offlinePage.ts). It does two things:
// - Offline page: when a whole page can't load because there is no connection, it shows
//   /offline.html instead of the browser's error. Nothing else is cached: pages, data and files
//   always come from the network, so nobody is ever shown an old copy.
// - Web push: src/frontend/lib/push.ts subscribes when a user turns push on in Settings. The server
//   sends { title, body, url, tag } (src/backend/services/push.ts).

// Change the version when offline.html changes, so installed workers fetch the new copy.
const OFFLINE_CACHE = 'bnr-offline-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(OFFLINE_CACHE);
      await cache.add(new Request(OFFLINE_URL, { cache: 'reload' }));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Remove the offline page saved by older versions of this worker.
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('bnr-offline-') && k !== OFFLINE_CACHE).map((k) => caches.delete(k)));
      // Lets page requests start while the worker wakes up, so pages don't load slower with it.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  // Only whole-page loads. Data, scripts, images and API calls are left to the browser as usual.
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    (async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(event.request);
      } catch {
        // No connection (an answer from the server, even an error page, is passed through above).
        return (await caches.match(OFFLINE_URL)) || Response.error();
      }
    })()
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    (async () => {
      await self.registration.showNotification(data.title || 'Biyahe ni Ray', {
        body: data.body || '',
        icon: '/logo.png',
        badge: '/logo.png',
        tag: data.tag || undefined,
        data: { url: data.url || '/notifications' },
      });
      // Open tabs refresh their bell count (src/frontend/hooks/useUnreadCount.ts).
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const tab of tabs) tab.postMessage({ type: 'bnr:notification' });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/notifications', self.location.origin);
  if (target.origin !== self.location.origin) return; // only ever open pages of this site
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const tab = tabs.find((t) => new URL(t.url).origin === target.origin);
      if (tab) {
        await tab.focus();
        if ('navigate' in tab) await tab.navigate(target.href);
        return;
      }
      await self.clients.openWindow(target.href);
    })()
  );
});
