// Registers public/sw.js for every visitor, so a page opened or reloaded without a connection shows
// the site's own offline page (public/offline.html) instead of the browser's error. The same worker
// handles web push (src/frontend/lib/push.ts registers it again when push is turned on; that is a no-op).
//
// Production only: in development a worker would keep serving old files and confuse fast refresh.

export function registerOfflinePage() {
  if (process.env.NODE_ENV !== 'production') return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      console.error('Service worker registration failed', err);
    });
  };
  // After the page has loaded, so the worker never competes with the page's own downloads.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
