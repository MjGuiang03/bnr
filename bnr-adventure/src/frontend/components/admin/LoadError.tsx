'use client';

import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import { OFFLINE_MESSAGE } from '@/frontend/lib/friendlyError';

/** Page-level "couldn't load" state with a retry. Shows a friendly message, never the raw error. */
export default function LoadError({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying?: boolean }) {
  const offline = message === OFFLINE_MESSAGE;
  const Icon = offline ? WifiOff : AlertTriangle;
  return (
    <div role="alert" className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <Icon className="h-4 w-4 shrink-0" />
      <p className="flex-1">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-300 bg-white px-3 text-xs font-medium text-rose-800 hover:bg-rose-100 transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
        Try again
      </button>
    </div>
  );
}
