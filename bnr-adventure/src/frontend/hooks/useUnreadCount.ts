'use client';

// Unread notification count for the bell icons. Refreshes every minute while the tab is visible,
// when the window regains focus, right after the notifications page marks something read, and when a
// push notification arrives (public/sw.js posts a message to open tabs).
// All bells on the page share one request.
import { useEffect, useState } from 'react';
import { getUnreadNotificationCount } from '@/frontend/data/client';

const CHANGED = 'bnr:notifications-changed';
const POLL_MS = 60_000;
const FRESH_MS = 15_000;

let cache = { userId: '', value: 0, at: 0 };
let inflight: { userId: string; promise: Promise<number> } | null = null;

function fetchCount(userId: string, force: boolean): Promise<number> {
  if (!force && cache.userId === userId && Date.now() - cache.at < FRESH_MS) return Promise.resolve(cache.value);
  if (inflight?.userId === userId) return inflight.promise;
  const promise = getUnreadNotificationCount(userId)
    .then((value) => {
      cache = { userId, value, at: Date.now() };
      return value;
    })
    .finally(() => {
      inflight = null;
    });
  inflight = { userId, promise };
  return promise;
}

/** Call after marking notifications read so every bell updates. */
export function notificationsChanged() {
  cache.at = 0;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGED));
}

export function useUnreadCount(userId?: string | null, enabled = true): number {
  const [count, setCount] = useState(() => (userId && cache.userId === userId ? cache.value : 0));

  useEffect(() => {
    if (!userId || !enabled) {
      setCount(0);
      return;
    }
    let alive = true;
    const load = (force = false) => {
      if (document.visibilityState === 'hidden') return;
      fetchCount(userId, force)
        .then((n) => alive && setCount(n))
        .catch(() => {});
    };
    const onFocus = () => load();
    const onChanged = () => load(true);

    const onWorkerMessage = (e: MessageEvent) => {
      if (e.data?.type === 'bnr:notification') load(true);
    };
    const worker = 'serviceWorker' in navigator ? navigator.serviceWorker : null;

    load();
    const timer = window.setInterval(() => load(true), POLL_MS);
    window.addEventListener('focus', onFocus);
    window.addEventListener(CHANGED, onChanged);
    worker?.addEventListener('message', onWorkerMessage);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(CHANGED, onChanged);
      worker?.removeEventListener('message', onWorkerMessage);
    };
  }, [userId, enabled]);

  return count;
}
