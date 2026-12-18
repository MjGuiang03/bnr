'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';

import { loginSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const v = useFormValidation(loginSchema, { email, password });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!v.submit()) return;
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('bnr-current-user', JSON.stringify(data.user));
      // Return to the page that asked for login, if it is one of ours.
      const next = new URLSearchParams(window.location.search).get('next');
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
      const isAdmin = data.user?.role === 'ADMIN';
      router.push(safeNext && (isAdmin || !safeNext.startsWith('/admin')) ? safeNext : isAdmin ? '/admin' : '/home');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope phone:items-start phone:bg-sand-light">
      <div className="w-full max-w-[420px] rounded-2xl bg-sand p-8 shadow-sm border border-forest/15 phone:border-0 phone:bg-transparent phone:p-0 phone:pt-2 phone:shadow-none">
        {/* Top bar */}
        <div className="flex items-center justify-between pb-6 border-b border-forest/15 mb-6 phone:hidden">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-forest/30">
              <span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-clay" />
            </span>
            <span className="font-display text-lg font-semibold text-forest tracking-tight">
              Biyahe ni Ray
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-muted hover:text-forest transition-colors"
          >
            Home
          </Link>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-clay">
            Welcome back
          </p>
          <h1 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.05em] leading-[1.05] text-forest">
            Continue the trail.
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted font-light leading-relaxed">
            Sign in to access your bookings, itinerary guides, and coordinator notes.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-xl bg-clay/10 border border-clay/30 px-3.5 py-2.5 text-xs text-clay font-medium leading-relaxed">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">
              Email address
            </label>
            <input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              maxLength={254}
              {...v.field('email')}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-forest/25 bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
            />
            <FieldError {...v.errorProps('email')} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">
              <span className="flex items-center justify-between">
                Password
                {EMAIL_AUTH_ENABLED && (
                  <Link href="/forgot-password" className="tap font-medium text-muted hover:text-forest transition-colors">
                    Forgot password?
                  </Link>
                )}
              </span>
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              maxLength={200}
              {...v.field('password')}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-xl border border-forest/25 bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
            />
            <FieldError {...v.errorProps('password')} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 min-h-[48px] flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-light active:translate-y-0 transition-colors disabled:opacity-50"
          >
            {loading ? 'Please wait…' : 'Sign in'}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-xs phone:text-sm text-muted">
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="tap font-semibold text-forest hover:text-clay underline underline-offset-2 transition-colors"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
