'use client';

// Unread notification count for the bell icons. Refreshes every minute while the tab is visible,
// when the window regains focus, right after the notifications page marks something read, and when a
// push notification arrives (public/sw.js posts a message to open tabs).
// All bells on the page share one request (SWR key ['getUnreadNotificationCount', userId]).
import { useEffect } from 'react';
import { mutate } from 'swr';
import { useRpc } from '@/frontend/data/hooks';

const isCountKey = (key: unknown) => Array.isArray(key) && key[0] === 'getUnreadNotificationCount';

/** Call after marking notifications read so every bell updates. */
export function notificationsChanged() {
  return mutate(isCountKey);
}

export function useUnreadCount(userId?: string | null, enabled = true): number {
  const { data } = useRpc(userId && enabled ? 'getUnreadNotificationCount' : null, [userId ?? undefined], {
    refreshInterval: 60_000,
    dedupingInterval: 15_000,
  });

  useEffect(() => {
    if (!userId || !enabled || !('serviceWorker' in navigator)) return;
    const onWorkerMessage = (e: MessageEvent) => {
      if (e.data?.type === 'bnr:notification') void notificationsChanged();
    };
    navigator.serviceWorker.addEventListener('message', onWorkerMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onWorkerMessage);
  }, [userId, enabled]);

  return userId && enabled ? (data ?? 0) : 0;
}
