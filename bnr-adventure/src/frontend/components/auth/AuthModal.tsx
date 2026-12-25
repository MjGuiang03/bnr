'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Phone, ShieldAlert, Lock, Mail, User as UserIcon } from 'lucide-react';
import Link from 'next/link';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { isPhone } from '@/frontend/hooks/usePhone';
import { useSheetDrag } from '@/frontend/hooks/useSheetDrag';

import { loginSchema, registerFormSchema, joinEmergencyContact } from '@/shared/validation';
import ConsentCheckbox from '@/frontend/components/legal/ConsentCheckbox';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars, digits11 } from '@/frontend/lib/inputFilters';
import PasswordChecklist from '@/frontend/components/ui/PasswordChecklist';
import PasswordMatch from '@/frontend/components/ui/PasswordMatch';
import OtpStep from '@/frontend/components/auth/OtpStep';
import Logo from '@/frontend/components/ui/Logo';
import { setCurrentUser } from '@/frontend/data/client';
interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
  onSuccess?: (user: any) => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login',
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [error, setError] = useState('');
  const [verifyEmail, setVerifyEmail] = useState('');
  const v = useFormValidation(
    mode === 'signup' ? registerFormSchema : loginSchema,
    mode === 'signup' ? { name, email, phone, emergencyName, emergencyPhone, password, confirmPassword, acceptPrivacy } : { email, password }
  );
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  // Phones show this panel as a bottom sheet.
  useSheetDrag(panelRef, onClose, { enabled: isOpen });
  useEffect(() => {
    // Let the closing transition run from wherever the swipe left the sheet.
    if (!isOpen && panelRef.current) panelRef.current.style.transform = '';
  }, [isOpen]);

  // Sync mode with initialMode prop when modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setVerifyEmail('');
    }
  }, [isOpen, initialMode]);

  // Lock body scroll when open & handle ESC
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const returnTo = document.activeElement as HTMLElement | null;
      // Phones: don't throw the keyboard up over a sheet that is still sliding in.
      if (!isPhone()) setTimeout(() => panelRef.current?.querySelector<HTMLElement>('input')?.focus(), 50);
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
        if (e.key !== 'Tab' || !panelRef.current) return;
        const els = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea');
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
        returnTo?.focus?.();
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!v.submit()) return;

    setLoading(true);

    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { name, email, password, phone, emergencyContact: joinEmergencyContact(emergencyName, emergencyPhone), acceptPrivacy }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.needsVerification) {
        // Signup done, or login by someone who never confirmed: continue with the emailed code.
        if (res.status === 403) {
          fetch('/api/auth/resend-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: data.email }) }).catch(() => {});
        }
        setVerifyEmail(data.email);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      setCurrentUser(data.user);
      if (onSuccess) onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] transition-opacity duration-300 font-manrope ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
      // React 19 reads inert as a boolean: '' would mean false and leave the closed form focusable.
      inert={!isOpen}
    >
      {/* Dimmed backdrop */}
      <div
        className="absolute inset-0 bg-forest-deep/60 transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Drawer from Right */}
      <aside
        ref={panelRef}
        className={`fixed inset-y-0 right-0 z-[101] flex h-full w-full max-w-[460px] flex-col justify-between overflow-y-auto bg-sand p-6 sm:p-8 shadow-sm border-l border-forest/15 transform transition-transform duration-300 ease-out phone:inset-x-0 phone:top-auto phone:h-auto phone:max-h-[92dvh] phone:max-w-none phone:overscroll-contain phone:rounded-t-3xl phone:border-0 phone:bg-sand-light phone:px-4 phone:pt-0 phone:pb-[max(1rem,env(safe-area-inset-bottom))] phone:duration-[400ms] phone:ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isOpen ? 'translate-x-0 phone:translate-y-0' : 'translate-x-full phone:translate-x-0 phone:translate-y-full'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div>
          <span aria-hidden="true" className="sheet-handle" />
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-6 border-b border-forest/15 phone:border-0 phone:pb-0">
            <div className="flex items-center gap-3">
              <Logo size={32} />
              <span className="font-display text-lg font-semibold text-forest tracking-tight">
                Biyahe ni Ray
              </span>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full text-forest hover:bg-forest/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {verifyEmail ? (
            <OtpStep
              email={verifyEmail}
              onVerified={(u) => { if (onSuccess) onSuccess(u); onClose(); }}
              onBack={() => { setVerifyEmail(''); setMode('signup'); }}
            />
          ) : (
          <>
          {/* Heading with Landing Page Font: Bricolage Grotesque (font-display) */}
          <div className="mt-8 phone:mt-3">
            <p className="text-xs font-semibold text-clay">
              {mode === 'login' ? 'Welcome back' : 'Start your journey'}
            </p>
            <h2 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.05em] leading-[1.05] text-forest">
              {mode === 'login' ? 'Continue the trail.' : 'Walk with us.'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted font-light leading-relaxed">
              {mode === 'login'
                ? 'Sign in to access your bookings, itinerary guides, and coordinator notes.'
                : 'Create your explorer profile to secure your trail slots and insurance permits.'}
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mt-5 rounded-xl bg-clay/10 border border-clay/30 px-3.5 py-2.5 text-xs text-clay font-medium leading-relaxed">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4 phone:mt-4 phone:space-y-3">
            {mode === 'signup' && (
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
                    maxLength={80}
                    {...v.field('name')}
                    onChange={(e) => setName(nameChars(e.target.value))}
                    placeholder="e.g. Juan Dela Cruz"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                  />
                </div>
                <FieldError {...v.errorProps('name')} />
              </div>
            )}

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
                  maxLength={254}
                  {...v.field('email')}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                />
              </div>
              <FieldError {...v.errorProps('email')} />
            </div>

            {mode === 'signup' && (
              <>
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
                        maxLength={11}
                        {...v.field('phone')}
                        onChange={(e) => setPhone(digits11(e.target.value))}
                        placeholder="09171234567"
                        required
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest/25 bg-white text-xs text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                      />
                    </div>
                    <FieldError {...v.errorProps('phone')} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-forest mb-1.5">
                      Emergency contact name
                    </label>
                    <div className="relative">
                      <ShieldAlert className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        autoComplete="off"
                        value={emergencyName}
                        maxLength={60}
                        {...v.field('emergencyName')}
                        onChange={(e) => setEmergencyName(nameChars(e.target.value))}
                        placeholder="Maria Cruz"
                        required
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest/25 bg-white text-xs text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                      />
                    </div>
                    <FieldError {...v.errorProps('emergencyName')} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-forest mb-1.5">
                      Emergency contact number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        autoComplete="off"
                        inputMode="tel"
                        value={emergencyPhone}
                        maxLength={11}
                        {...v.field('emergencyPhone')}
                        onChange={(e) => setEmergencyPhone(digits11(e.target.value))}
                        placeholder="09171234567"
                        required
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest/25 bg-white text-xs text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                      />
                    </div>
                    <FieldError {...v.errorProps('emergencyPhone')} />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">
                <span className="flex items-center justify-between">
                  Password
                  {EMAIL_AUTH_ENABLED && mode === 'login' && (
                    <Link href="/forgot-password" onClick={onClose} className="font-medium text-muted hover:text-forest transition-colors">
                      Forgot password?
                    </Link>
                  )}
                </span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  maxLength={mode === 'signup' ? 72 : 200}
                  {...v.field('password')}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                />
              </div>
              {mode === 'signup' && password ? <PasswordChecklist value={password} /> : <FieldError {...v.errorProps('password')} />}
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-forest mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    maxLength={72}
                    {...v.field('confirmPassword')}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-forest/25 bg-white text-xs sm:text-sm text-ink placeholder:text-muted/50 outline-none focus:border-forest focus:ring-4 focus:ring-forest/10 transition-colors"
                  />
                </div>
                {confirmPassword ? <PasswordMatch password={password} confirm={confirmPassword} /> : <FieldError {...v.errorProps('confirmPassword')} />}
              </div>
            )}

            {mode === 'signup' && (
              <ConsentCheckbox checked={acceptPrivacy} onChange={setAcceptPrivacy} field={v.field('acceptPrivacy')} error={v.errorProps('acceptPrivacy')} />
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 min-h-[48px] flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-light active:translate-y-0 transition-colors disabled:opacity-50"
            >
              <span>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
            </button>
          </form>

          {/* Quick toggle at bottom of form */}
          <div className="mt-5 phone:mt-2 phone:text-sm text-center text-xs text-muted">
            {mode === 'login' ? (
              <span>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    v.reset();
                  }}
                  className="font-semibold text-forest hover:text-clay underline underline-offset-2 transition-colors"
                >
                  Sign up
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    v.reset();
                  }}
                  className="font-semibold text-forest hover:text-clay underline underline-offset-2 transition-colors"
                >
                  Sign in
                </button>
              </span>
            )}
          </div>
                  </>
          )}
</div>

        {/* Footer Brand Info */}
        <div className="pt-6 border-t border-forest/15 mt-8 phone:hidden">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Leave no trace</span>
            <span className="font-semibold text-forest">Biyahe ni Ray · Est. 2017</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
