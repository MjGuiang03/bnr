'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone, ShieldAlert, Lock, Mail, User as UserIcon } from 'lucide-react';
import { registerSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars, phoneChars } from '@/frontend/lib/inputFilters';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const v = useFormValidation(registerSchema, { name, email, password, phone, emergencyContact });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!v.submit()) return;
    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone, emergencyContact }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Registration failed');
      localStorage.setItem('bnr-current-user', JSON.stringify(data.user));
      router.push('/home');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope phone:items-start phone:bg-sand-light">
      <div className="w-full max-w-[460px] rounded-2xl bg-sand p-8 shadow-sm border border-forest/15 phone:border-0 phone:bg-transparent phone:p-0 phone:pt-2 phone:shadow-none">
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
            Start your journey
          </p>
          <h1 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.05em] leading-[1.05] text-forest">
            Walk with us.
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted font-light leading-relaxed">
            Create your explorer profile to secure your trail slots and permits.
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
              Full name
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="name"
                autoCapitalize="words"
                value={name}
                onChange={(e) => setName(nameChars(e.target.value))}
                maxLength={80}
                {...v.field('name')}
                placeholder="e.g. Juan Dela Cruz"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
              />
            </div>
            <FieldError {...v.errorProps('name')} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={254}
                {...v.field('email')}
                placeholder="you@example.com"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
              />
            </div>
            <FieldError {...v.errorProps('email')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">
                Mobile number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(phoneChars(e.target.value))}
                  inputMode="tel"
                  maxLength={20}
                  {...v.field('phone')}
                  placeholder="0917 123 4567"
                  required
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest/25 bg-white text-xs text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                />
              </div>
              <FieldError {...v.errorProps('phone')} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">
                Emergency contact
              </label>
              <div className="relative">
                <ShieldAlert className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  maxLength={120}
                  {...v.field('emergencyContact')}
                  placeholder="Name & Contact #"
                  required
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest/25 bg-white text-xs text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                />
              </div>
              <FieldError {...v.errorProps('emergencyContact')} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={72}
                {...v.field('password')}
                placeholder="At least 8 characters, with a letter and a number"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
              />
            </div>
            <FieldError {...v.errorProps('password')} />
          </div>

          <div className="action-bar phone:!border-0 phone:!bg-sand-light">
          <button
            type="submit"
            disabled={loading}
            className="mt-2 min-h-[48px] flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-light active:translate-y-0 transition-colors disabled:opacity-50"
          >
            {loading ? 'Please wait…' : 'Create account'}
          </button>
          </div>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-xs phone:text-sm text-muted">
          Already have an account?{' '}
          <Link
            href="/login"
            className="tap font-semibold text-forest hover:text-clay underline underline-offset-2 transition-colors"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
