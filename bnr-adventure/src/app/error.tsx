'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled runtime error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4 text-ink">
      <div className="max-w-md w-full bg-white rounded-2xl p-8 sm:p-10 border border-forest/15 text-center shadow-sm font-manrope">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold mb-3">
          Temporary trail obstacle
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-forest tracking-tight mb-2">
          Something went wrong
        </h1>

        <p className="text-xs sm:text-sm text-muted leading-relaxed mb-6">
          We encountered an unexpected condition while rendering this path. Your session and saved data are intact.
        </p>

        {error.message && (
          <div className="p-3 bg-sand/70 rounded-xl text-left text-xs text-muted font-mono mb-6 truncate border border-forest/10">
            {error.message}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <button
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>

          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-forest/20 text-forest text-xs font-semibold hover:bg-forest/5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
