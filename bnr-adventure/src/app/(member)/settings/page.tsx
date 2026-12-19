'use client';

import { SettingsSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

import { useState, useEffect } from 'react';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import EmailVerifyNotice from '@/frontend/components/auth/EmailVerifyNotice';
import { updateUser as dbUpdateUser, updateNotificationPrefs } from '@/frontend/data/client';
import {
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';

import { profileSchema, changePasswordFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars } from '@/frontend/lib/inputFilters';
import { LegalLink } from '@/frontend/components/legal/LegalModal';
import { PUSH_ENABLED } from '@/shared/config/features';
import { disablePush, enablePush, pushState, pushSupport } from '@/frontend/lib/push';

type PushUi = 'loading' | 'on' | 'off' | 'blocked' | 'unsupported' | 'needs-install';
export default function SettingsPage() {
  const { currentUser, loading, logout, updateUser } = useAppAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const profileV = useFormValidation(profileSchema.pick({ name: true }), { name });
  const passwordV = useFormValidation(changePasswordFormSchema, { currentPassword, newPassword, confirmPassword });

  // Notifications: saved on the account as soon as a switch changes.
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [bookingUpdates, setBookingUpdates] = useState(true);
  const [prefsError, setPrefsError] = useState('');
  // Push is per device, not per account: this browser's subscription.
  const [push, setPush] = useState<PushUi>('loading');
  const [pushBusy, setPushBusy] = useState(false);

  // Your data (Data Privacy Act): download and delete
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Sync local state once user loads. Keyed on the fields, so saving a switch keeps an unsaved name edit.
  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setEmail(currentUser.email || '');
    }
  }, [currentUser?.id, currentUser?.name, currentUser?.email]);

  useEffect(() => {
    if (!currentUser) return;
    setEmailNotifs(currentUser.emailNotifications !== false);
    setBookingUpdates(currentUser.bookingUpdates !== false);
  }, [currentUser?.id, currentUser?.emailNotifications, currentUser?.bookingUpdates]);

  useEffect(() => {
    if (!currentUser?.id || !PUSH_ENABLED) return;
    const support = pushSupport();
    if (support !== 'ok') {
      setPush(support === 'needs-install' ? 'needs-install' : 'unsupported');
      return;
    }
    pushState()
      .then(setPush)
      .catch(() => setPush('off'));
  }, [currentUser?.id]);

  const togglePush = async () => {
    setPrefsError('');
    setPushBusy(true);
    try {
      if (push === 'on') {
        await disablePush();
        setPush('off');
      } else {
        await enablePush();
        setPush('on');
      }
    } catch (e: any) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') setPush('blocked');
      setPrefsError(e?.message || 'We couldn’t change push notifications. Try again.');
    } finally {
      setPushBusy(false);
    }
  };

  const savePref = async (key: 'emailNotifications' | 'bookingUpdates', value: boolean, setter: (v: boolean) => void) => {
    if (!currentUser) return;
    setter(value);
    setPrefsError('');
    try {
      const saved = await updateNotificationPrefs(currentUser.id, { [key]: value });
      if (!saved) throw new Error('');
      updateUser({ ...currentUser, ...saved });
    } catch (e: any) {
      setter(!value);
      setPrefsError(e?.message || 'We couldn’t save that setting. Try again.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (!currentUser || !profileV.submit()) return;
    // Email changes need verification, so only the name is saved for now.
    try {
      const saved = await dbUpdateUser(currentUser.id, { name });
      if (saved) updateUser({ ...currentUser, ...saved });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err: any) {
      setProfileError(err?.message || 'We couldn’t save your profile. Try again.');
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentUser || !passwordV.submit()) return;

    const res = await fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPasswordError(data.error || 'We couldn’t change your password. Try again.');
      return;
    }

    setPasswordSaved(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    passwordV.reset();
    setTimeout(() => setPasswordSaved(false), 2500);
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    if (!deletePassword) { setDeleteError('Enter your password.'); return; }
    setDeleting(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDeleteError(data.error || 'We couldn’t delete your account. Try again.');
        return;
      }
      localStorage.removeItem('bnr-current-user');
      window.location.href = '/';
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <SettingsSkeleton />;

  return (
    <div className="min-h-screen bg-sand flex flex-col">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
      />

      <div className="flex flex-1">
        <AppSidebar
          currentUser={currentUser}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={logout}
        />

        <div className="flex-1 min-w-0">
          <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">

            {/* Page Header */}
            <h1 className="font-display text-3xl font-semibold text-forest tracking-tight phone:hidden">Settings</h1>

            <EmailVerifyNotice user={currentUser} />

            {/* ── Profile Info ── */}
            <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
              <h2 className="px-6 pt-6 phone:px-4 phone:pt-4 font-display font-semibold text-lg text-forest">Profile</h2>
              <form onSubmit={handleSaveProfile} noValidate className="p-6 pt-4 space-y-4 phone:p-4 phone:pt-3">
                {profileSaved && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Profile saved.
                  </div>
                )}
                {profileError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />{profileError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="settings-name" className="block text-xs font-semibold text-forest mb-1.5">Full name</label>
                    <div className="relative">
                      <input
                        id="settings-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(nameChars(e.target.value))}
                        maxLength={80}
                        {...profileV.field('name')}
                        required
                        className="w-full px-4 py-2.5 rounded-xl bg-sand/60 border border-forest/20 text-sm text-forest outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
                      />
                    </div>
                    <FieldError {...profileV.errorProps('name')} />
                  </div>
                  <div>
                    <label htmlFor="settings-email" className="block text-xs font-semibold text-forest mb-1.5">Email address</label>
                    <div className="relative">
                      <input
                        id="settings-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-2.5 rounded-xl bg-sand/60 border border-forest/20 text-sm text-forest outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button type="submit" className="rounded-full bg-forest text-white px-6 py-2.5 text-xs font-semibold hover:bg-forest-light transition-colors shadow-sm phone:w-full phone:min-h-[48px] phone:text-base">
                    Save profile
                  </button>
                </div>
              </form>
            </section>

            {/* ── Password ── */}
            <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
              <h2 className="px-6 pt-6 phone:px-4 phone:pt-4 font-display font-semibold text-lg text-forest">Change password</h2>
              <form onSubmit={handleSavePassword} noValidate className="p-6 pt-4 space-y-4 phone:p-4 phone:pt-3">
                {passwordSaved && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Password updated.
                  </div>
                )}
                {passwordError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />{passwordError}
                  </div>
                )}

                {[
                  { label: 'Current password', name: 'currentPassword', value: currentPassword, setter: setCurrentPassword },
                  { label: 'New password', name: 'newPassword', value: newPassword, setter: setNewPassword },
                  { label: 'Confirm new password', name: 'confirmPassword', value: confirmPassword, setter: setConfirmPassword },
                ].map(({ label, name, value, setter }) => (
                  <div key={label}>
                    <label htmlFor={`pw-${label}`} className="block text-xs font-semibold text-forest mb-1.5">{label}</label>
                    <div className="relative">
                      <input
                        id={`pw-${label}`}
                        type={showPasswords ? 'text' : 'password'}
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                        maxLength={name === 'currentPassword' ? 200 : 72}
                        {...passwordV.field(name)}
                        required
                        autoComplete={label === 'Current password' ? 'current-password' : 'new-password'}
                        className="w-full px-4 py-2.5 rounded-xl bg-sand/60 border border-forest/20 text-sm text-forest outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
                      />
                    </div>
                    <FieldError {...passwordV.errorProps(name)} />
                  </div>
                ))}

                <div className="flex items-center justify-between gap-3 phone:flex-col phone:items-start phone:gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest transition-colors"
                  >
                    {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {showPasswords ? 'Hide passwords' : 'Show passwords'}
                  </button>
                  <button type="submit" className="rounded-full bg-forest text-white px-6 py-2.5 text-xs font-semibold hover:bg-forest-light transition-colors shadow-sm phone:w-full phone:min-h-[48px] phone:text-base">
                    Update password
                  </button>
                </div>
              </form>
            </section>

            {/* ── Notifications ── */}
            <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
              <h2 className="px-6 pt-6 phone:px-4 phone:pt-4 font-display font-semibold text-lg text-forest">Notifications</h2>
              <div className="px-6 pb-4 pt-2 phone:px-4">
                {[
                  {
                    label: 'Email notifications',
                    desc: 'Booking updates, reminders and urgent trail advisories by email. Payment results, schedule changes and security alerts are always emailed.',
                    value: emailNotifs,
                    onToggle: () => savePref('emailNotifications', !emailNotifs, setEmailNotifs),
                  },
                  {
                    label: 'Booking status updates',
                    desc: 'Get notified when we confirm, cancel or complete your booking.',
                    value: bookingUpdates,
                    onToggle: () => savePref('bookingUpdates', !bookingUpdates, setBookingUpdates),
                  },
                  ...(PUSH_ENABLED
                    ? [
                        {
                          label: 'Push notifications on this device',
                          desc:
                            push === 'unsupported'
                              ? 'This browser can’t show push notifications. Try Chrome, Edge, Firefox or Safari.'
                              : push === 'needs-install'
                                ? 'On iPhone or iPad: tap Share, then Add to Home Screen. Open Biyahe ni Ray from your Home Screen and turn this on there.'
                                : push === 'blocked'
                                  ? 'Notifications are blocked for this site. Allow them in your browser’s site settings, then turn this on.'
                                  : 'Get every notification on this phone or computer, even when the site is closed. Turn it on for each device you use.',
                          value: push === 'on',
                          disabled: pushBusy || push === 'loading' || push === 'unsupported' || push === 'needs-install',
                          onToggle: togglePush,
                        },
                      ]
                    : []),
                ].map(({ label, desc, value, onToggle, disabled }: { label: string; desc: string; value: boolean; onToggle: () => void; disabled?: boolean }) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-3 border-b border-forest/10 last:border-0">
                    <div>
                      <p className="text-sm font-semibold text-forest">{label}</p>
                      <p className="text-xs text-muted mt-0.5">{desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={value}
                      aria-label={label}
                      disabled={disabled}
                      onClick={onToggle}
                      className={`tap relative h-[22px] w-10 rounded-full transition-colors shrink-0 mt-0.5 disabled:opacity-40 disabled:cursor-not-allowed ${value ? 'bg-forest' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute phone:left-0 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                ))}
                {prefsError && (
                  <p role="alert" className="pt-2 text-xs font-semibold text-red-700">
                    {prefsError}
                  </p>
                )}
              </div>
            </section>

            {/* ── Your data ── */}
            <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
              <h2 className="px-6 pt-6 phone:px-4 phone:pt-4 font-display font-semibold text-lg text-forest">Your data</h2>
              <div className="p-6 pt-2 space-y-5 phone:p-4 phone:pt-2">
                <p className="text-xs text-muted leading-relaxed">
                  See how we use your information in our <LegalLink doc="privacy" className="font-semibold text-forest underline underline-offset-2" />.
                </p>
                <div className="flex items-start justify-between gap-4 phone:flex-col phone:gap-2">
                  <div>
                    <p className="text-sm font-semibold text-forest">Download your data</p>
                    <p className="text-xs text-muted mt-0.5">Your profile, bookings, payments, waivers and reviews as a JSON file.</p>
                  </div>
                  <a href="/api/account/export" download className="shrink-0 rounded-full border border-forest/25 px-5 py-2 text-xs font-semibold text-forest hover:bg-sand transition-colors phone:w-full phone:text-center phone:min-h-[44px] phone:leading-[28px]">
                    Download
                  </a>
                </div>
                <div className="border-t border-forest/10 pt-5">
                  <div className="flex items-start justify-between gap-4 phone:flex-col phone:gap-2">
                    <div>
                      <p className="text-sm font-semibold text-rose-700">Delete your account</p>
                      <p className="text-xs text-muted mt-0.5">
                        Removes your name, contact details, waivers and reviews. Booking and payment records are kept without your details, as tax law requires. This can’t be undone.
                      </p>
                    </div>
                    {!deleteOpen && (
                      <button type="button" onClick={() => setDeleteOpen(true)} className="shrink-0 rounded-full border border-rose-300 px-5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors phone:w-full phone:min-h-[44px]">
                        Delete account
                      </button>
                    )}
                  </div>
                  {deleteOpen && (
                    <form onSubmit={handleDeleteAccount} noValidate className="mt-4 space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                      {deleteError && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                          <AlertCircle className="w-4 h-4 shrink-0" />{deleteError}
                        </div>
                      )}
                      <label htmlFor="delete-password" className="block text-xs font-semibold text-forest">Enter your password to confirm</label>
                      <input
                        id="delete-password"
                        type="password"
                        autoComplete="current-password"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        maxLength={200}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-forest/20 text-sm text-forest outline-none focus:border-forest focus:ring-2 focus:ring-forest/10"
                      />
                      <div className="flex justify-end gap-2 phone:flex-col-reverse">
                        <button type="button" onClick={() => { setDeleteOpen(false); setDeletePassword(''); setDeleteError(''); }} className="rounded-full px-5 py-2 text-xs font-semibold text-muted hover:text-forest phone:min-h-[44px]">
                          Keep my account
                        </button>
                        <button type="submit" disabled={deleting} className="rounded-full bg-rose-700 text-white px-5 py-2 text-xs font-semibold hover:bg-rose-800 transition-colors disabled:opacity-50 phone:min-h-[44px]">
                          {deleting ? 'Deleting…' : 'Delete my account'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
