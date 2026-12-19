// Service worker for web push notifications. Registered by src/frontend/lib/push.ts when a user turns
// push on in Settings. The server sends { title, body, url, tag } (src/backend/services/push.ts).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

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
