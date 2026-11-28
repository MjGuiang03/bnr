'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
      if (data.user?.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/home');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center p-4 font-manrope">
      <div className="w-full max-w-[420px] rounded-[28px] bg-[#f4f0e6] p-8 shadow-[0_20px_60px_rgba(24,58,43,0.12)] border border-[#183a2b]/15">
        {/* Top bar */}
        <div className="flex items-center justify-between pb-6 border-b border-[#183a2b]/15 mb-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-[#183a2b]/30">
              <span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-[#c56a43]" />
            </span>
            <span className="font-display text-lg font-semibold text-[#183a2b] tracking-tight">
              Biyahe ni Ray
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-bold text-[#667068] hover:text-[#183a2b] transition-colors"
          >
            ← Home
          </Link>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Welcome back
          </p>
          <h1 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.05em] leading-[1.05] text-[#183a2b]">
            Continue the trail.
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#667068] font-light leading-relaxed">
            Sign in to access your bookings, itinerary guides, and coordinator notes.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-xl bg-[#c56a43]/10 border border-[#c56a43]/30 px-3.5 py-2.5 text-xs text-[#c56a43] font-medium leading-relaxed">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-[#183a2b]/25 bg-white px-4 py-3 text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-xl border border-[#183a2b]/25 bg-white px-4 py-3 text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 min-h-[48px] flex w-full items-center justify-center gap-2 rounded-full bg-[#183a2b] py-3 text-sm font-bold text-white shadow-[0_10px_25px_rgba(24,58,43,0.2)] hover:bg-[#285740] hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50"
          >
            {loading ? 'Please wait...' : 'Sign In ↗'}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-[#667068]">
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="font-bold text-[#183a2b] hover:text-[#c56a43] underline underline-offset-2 transition-colors"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
