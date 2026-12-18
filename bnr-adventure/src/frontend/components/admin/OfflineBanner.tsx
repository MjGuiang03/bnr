'use client';

import { useEffect, useRef, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { useOnline } from '@/frontend/hooks/useOnline';

/**
 * Admin-wide connection notice. While offline it stays pinned under the top bar;
 * when the connection returns it says so for a few seconds and offers a reload.
 */
export default function OfflineBanner() {
  const online = useOnline();
  const wasOffline = useRef(false);
  const [backOnline, setBackOnline] = useState(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setBackOnline(false);
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      setBackOnline(true);
      const t = setTimeout(() => setBackOnline(false), 6000);
      return () => clearTimeout(t);
    }
  }, [online]);

  if (online && !backOnline) return null;

  return (
    <div role="status" aria-live="polite" className="sticky top-12 phone:top-0 z-30 px-4 sm:px-6 lg:px-8 pt-3">
      {online ? (
        <div className="mx-auto flex max-w-7xl items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          <Wifi className="h-4 w-4 shrink-0" />
          <span className="flex-1">You’re back online.</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tap text-sm font-medium text-emerald-900 underline underline-offset-2"
          >
            Reload data
          </button>
        </div>
      ) : (
        <div className="mx-auto flex max-w-7xl items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            You’re offline. You’re seeing the last loaded data, and changes won’t save until you reconnect.
          </span>
        </div>
      )}
    </div>
  );
}
