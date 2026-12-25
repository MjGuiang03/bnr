'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

/** True while the browser reports a network connection. Assumes online during server render. */
export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}

/**
 * The connection notices (OfflineBanner for admin, ConnectionNotice elsewhere): `online`, plus
 * `backOnline`, true for `ms` after the connection returns so the notice can say so.
 */
export function useConnectionNotice(ms = 6000) {
  const online = useOnline();
  const [seen, setSeen] = useState(online);
  const [backOnline, setBackOnline] = useState(false);
  // The connection changed: coming back shows "back online", going offline hides it.
  if (online !== seen) {
    setSeen(online);
    setBackOnline(online);
  }

  useEffect(() => {
    if (!backOnline) return;
    const t = setTimeout(() => setBackOnline(false), ms);
    return () => clearTimeout(t);
  }, [backOnline, ms]);

  return { online, backOnline };
}
