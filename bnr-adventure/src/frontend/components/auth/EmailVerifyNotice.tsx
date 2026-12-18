'use client';

import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';

// Shown to signed-in users whose email isn't confirmed yet. Hidden while EMAIL_AUTH is off.
export default function EmailVerifyNotice({ user }: { user: { email?: string; emailVerified?: string } | null }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  if (!EMAIL_AUTH_ENABLED || !user || user.emailVerified) return null;

  const send = async () => {
    setState('sending');
    const res = await fetch('/api/auth/send-verification', { method: 'POST', credentials: 'same-origin' }).catch(() => null);
    setState(res?.ok ? 'sent' : 'error');
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.5} />
        <p className="text-sm text-amber-900">
          {state === 'sent'
            ? `Link sent to ${user.email}. It expires in 24 hours.`
            : `Confirm ${user.email} so booking updates reach you.`}
          {state === 'error' && ' We couldn’t send it. Try again.'}
        </p>
      </div>
      {state !== 'sent' && (
        <button
          type="button"
          onClick={send}
          disabled={state === 'sending'}
          className="self-start rounded-full border border-amber-300 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60 transition-colors sm:self-auto"
        >
          {state === 'sending' ? 'Sending…' : 'Send confirmation link'}
        </button>
      )}
    </section>
  );
}
