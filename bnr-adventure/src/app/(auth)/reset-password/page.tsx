'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AuthCard, { inputClass, buttonClass } from '@/frontend/components/auth/AuthCard';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';

import { resetPasswordFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const v = useFormValidation(resetPasswordFormSchema, { password, confirm });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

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
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong. Try again.');
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthCard title="Password changed" subtitle="You can now log in with your new password.">
        <Link href="/?auth=login" className={buttonClass}>Log in</Link>
      </AuthCard>
    );
  }

  if (!token) {
    return (
      <AuthCard title="Link incomplete" subtitle="Open the link from your email again, or ask for a new one.">
        <Link href="/forgot-password" className={buttonClass}>Send a new link</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle="Use at least 8 characters.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block">
          <span className="block text-xs font-semibold text-forest mb-1.5">New password</span>
          <input type="password" required value={password} maxLength={72} {...v.field('password')} onChange={(e) => setPassword(e.target.value)} className={inputClass} autoComplete="new-password" />
          <FieldError {...v.errorProps('password')} />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold text-forest mb-1.5">Confirm new password</span>
          <input type="password" required value={confirm} maxLength={72} {...v.field('confirm')} onChange={(e) => setConfirm(e.target.value)} className={inputClass} autoComplete="new-password" />
          <FieldError {...v.errorProps('confirm')} />
        </label>
        {error && (
          <p className="text-sm text-rose-700">
            {error}{' '}
            {error.includes('expired') && <Link href="/forgot-password" className="underline">Send a new link</Link>}
          </p>
        )}
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </AuthCard>
  );
}
