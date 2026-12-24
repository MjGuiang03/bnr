'use client';

import { useEffect, useRef, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { setCurrentUser } from '@/frontend/data/client';

const COOLDOWN = 30;

/** "Enter the 6-digit code we emailed you." Calls onVerified(user) once the server accepts the code. */
export default function OtpStep({
  email,
  onVerified,
  onBack,
}: {
  email: string;
  onVerified: (user: any) => void;
  onBack: () => void;
}) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const focusBox = (i: number) => boxes.current[Math.max(0, Math.min(5, i))]?.focus();

  useEffect(() => { focusBox(0); }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const submit = async (value: string) => {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'We couldn’t check that code. Try again.');
      setCurrentUser(data.user);
      onVerified(data.user);
    } catch (err: any) {
      setError(err instanceof TypeError ? 'No internet connection. Check it and try again.' : err.message);
      setDigits(Array(6).fill(''));
      setTimeout(() => focusBox(0), 0);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    setNotice('');
    setWait(COOLDOWN);
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'We couldn’t send a new code. Try again.');
      setNotice('New code sent. Check your inbox.');
    } catch (err: any) {
      setError(err instanceof TypeError ? 'No internet connection. Check it and try again.' : err.message);
    }
  };

  return (
    <div className="mt-8 phone:mt-4">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-forest/10 text-forest">
        <MailCheck className="h-5 w-5" />
      </span>
      <h2 className="font-display mt-4 text-3xl font-medium tracking-[-0.04em] leading-[1.05] text-forest">Check your email</h2>
      <p className="mt-2 text-sm text-muted leading-relaxed">
        We sent a 6-digit code to <span className="font-semibold text-forest break-all">{email}</span>. It expires in 10 minutes.
      </p>

      {error && (
        <div role="alert" className="mt-5 rounded-xl bg-clay/10 border border-clay/30 px-3.5 py-2.5 text-xs text-clay font-medium leading-relaxed">{error}</div>
      )}
      {notice && !error && (
        <div role="status" className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium">{notice}</div>
      )}

      <div className="mt-6" role="group" aria-label="6-digit verification code">
        <div className="flex justify-between gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { boxes.current[i] = el; }}
              value={d}
              disabled={busy}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              aria-label={`Digit ${i + 1}`}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(-1);
                const next = [...digits];
                next[i] = v;
                setDigits(next);
                if (v && i < 5) focusBox(i + 1);
                if (next.every(Boolean)) submit(next.join(''));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !digits[i] && i > 0) {
                  e.preventDefault();
                  const next = [...digits];
                  next[i - 1] = '';
                  setDigits(next);
                  focusBox(i - 1);
                } else if (e.key === 'ArrowLeft') { e.preventDefault(); focusBox(i - 1); }
                else if (e.key === 'ArrowRight') { e.preventDefault(); focusBox(i + 1); }
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                if (!pasted) return;
                e.preventDefault();
                const next = Array.from({ length: 6 }, (_, k) => pasted[k] ?? '');
                setDigits(next);
                focusBox(Math.min(pasted.length, 5));
                if (next.every(Boolean)) submit(next.join(''));
              }}
              className={`h-14 w-full min-w-0 rounded-xl border bg-white text-center text-2xl font-semibold tabular-nums text-ink outline-none transition-colors focus:border-forest focus:ring-4 focus:ring-forest/10 disabled:opacity-60 ${error ? 'border-clay/60' : 'border-forest/25'}`}
              style={{ minWidth: 0 }}
            />
          ))}
        </div>
        <p className="mt-3 h-4 text-xs text-muted" aria-live="polite">{busy ? 'Checking…' : ''}</p>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <button type="button" onClick={onBack} className="font-semibold text-forest underline underline-offset-2">Use a different email</button>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0}
          className="font-semibold text-forest underline underline-offset-2 disabled:no-underline disabled:text-muted"
        >
          {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </button>
      </div>
    </div>
  );
}
