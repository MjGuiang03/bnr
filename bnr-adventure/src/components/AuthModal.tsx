'use client';

import { useState, useEffect } from 'react';
import { X, ArrowRight, Phone, ShieldAlert, Lock, Mail, User as UserIcon } from 'lucide-react';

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
  const [emergencyContact, setEmergencyContact] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Sync mode with initialMode prop when modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
    }
  }, [isOpen, initialMode]);

  // Lock body scroll when open & handle ESC
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please verify and try again.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);

    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { name, email, password, phone, emergencyContact }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      localStorage.setItem('bnr-current-user', JSON.stringify(data.user));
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
    >
      {/* Dimmed backdrop */}
      <div
        className="absolute inset-0 bg-[#0d2418]/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Drawer from Right */}
      <aside
        className={`fixed inset-y-0 right-0 z-[101] flex h-full w-full max-w-[460px] flex-col justify-between overflow-y-auto bg-[#f4f0e6] p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.25)] border-l border-[#183a2b]/15 transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div>
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-6 border-b border-[#183a2b]/15">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-[#183a2b]/30">
                <span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-[#c56a43]" />
              </span>
              <span className="font-display text-lg font-semibold text-[#183a2b] tracking-tight">
                Biyahe ni Ray
              </span>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full text-[#183a2b] hover:bg-[#183a2b]/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Heading with Landing Page Font: Bricolage Grotesque (font-display) */}
          <div className="mt-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#c56a43]">
              {mode === 'login' ? 'Welcome back' : 'Start your journey'}
            </p>
            <h2 className="font-display mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.05em] leading-[1.05] text-[#183a2b]">
              {mode === 'login' ? 'Continue the trail.' : 'Walk with us.'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#667068] font-light leading-relaxed">
              {mode === 'login'
                ? 'Sign in to access your bookings, itinerary guides, and coordinator notes.'
                : 'Create your explorer profile to secure your trail slots and insurance permits.'}
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mt-5 rounded-xl bg-[#c56a43]/10 border border-[#c56a43]/30 px-3.5 py-2.5 text-xs text-[#c56a43] font-medium leading-relaxed">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Juan Dela Cruz"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs sm:text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs sm:text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                      Mobile Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0917 123 4567"
                        required
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                      Emergency Contact
                    </label>
                    <div className="relative">
                      <ShieldAlert className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        placeholder="Name & Contact #"
                        required
                        className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs sm:text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#183a2b]/25 bg-white text-xs sm:text-sm text-[#1b241e] placeholder:text-[#667068]/50 outline-none focus:border-[#183a2b] focus:ring-4 focus:ring-[#183a2b]/10 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 min-h-[48px] flex w-full items-center justify-center gap-2 rounded-full bg-[#183a2b] py-3 text-sm font-bold text-white shadow-[0_10px_25px_rgba(24,58,43,0.2)] hover:bg-[#285740] hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50"
            >
              <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In ↗' : 'Create Account ↗'}</span>
            </button>
          </form>

          {/* Quick toggle at bottom of form */}
          <div className="mt-5 text-center text-xs text-[#667068]">
            {mode === 'login' ? (
              <span>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className="font-bold text-[#183a2b] hover:text-[#c56a43] underline underline-offset-2 transition-colors"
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
                  }}
                  className="font-bold text-[#183a2b] hover:text-[#c56a43] underline underline-offset-2 transition-colors"
                >
                  Sign in
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Footer Brand Info */}
        <div className="pt-6 border-t border-[#183a2b]/15 mt-8">
          <div className="flex items-center justify-between text-xs text-[#667068]">
            <span>Leave No Trace</span>
            <span className="font-semibold text-[#183a2b]">Biyahe ni Ray · Est. 2017</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
