'use client';

import { Wifi, WifiOff } from 'lucide-react';
import { useConnectionNotice } from '@/frontend/hooks/useOnline';

/**
 * Connection notice for the public and member pages (admin pages have OfflineBanner). While offline it
 * stays on screen; when the connection returns it says so for a few seconds. Pages refresh their own
 * data on reconnect (SWR), so there is no reload button.
 *
 * Placed by MobileShell inside `.app`: on phones just under the top app bar (the toasts use the bottom),
 * on larger screens in the bottom-left corner, away from the centered toasts.
 */
export default function ConnectionNotice() {
  const { online, backOnline } = useConnectionNotice(4000);
  if (online && !backOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed z-50 left-4 bottom-4 max-w-sm phone:left-3 phone:right-3 phone:bottom-auto phone:max-w-none phone:top-[calc(var(--app-top,0px)+0.5rem)]"
    >
      {online ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 shadow-md">
          <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>You’re back online.</span>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 shadow-md">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>You’re offline. You can still read this page, but changes won’t save until you reconnect.</span>
        </div>
      )}
    </div>
  );
}
