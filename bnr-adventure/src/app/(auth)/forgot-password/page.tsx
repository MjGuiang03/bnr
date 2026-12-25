'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuthCard, { inputClass, buttonClass } from '@/frontend/components/auth/AuthCard';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';

import { forgotPasswordSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const v = useFormValidation(forgotPasswordSchema, { email });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!EMAIL_AUTH_ENABLED) {
    return (
      <AuthCard title="Password reset" subtitle="This isn’t available yet. Contact support to reset your password.">
        <Link href="/support" className={buttonClass}>Contact support</Link>
      </AuthCard>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!v.submit()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong. Try again.');
      setSent(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" subtitle={`If ${email} has an account, we sent a link to reset your password. It expires in 1 hour.`}>
        <Link href="/?auth=login" className={buttonClass}>Back to log in</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password" subtitle="Enter your email and we’ll send you a link to choose a new one.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block">
          <span className="block text-xs font-semibold text-forest mb-1.5">Email</span>
          <input type="email" required value={email} maxLength={254} {...v.field('email')} onChange={(e) => setEmail(e.target.value)} className={inputClass} autoComplete="email" />
          <FieldError {...v.errorProps('email')} />
        </label>
        {error && <p className="text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
    </AuthCard>
  );
}
