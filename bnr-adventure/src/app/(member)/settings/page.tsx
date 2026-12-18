'use client';

import { useState, useEffect } from 'react';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import EmailVerifyNotice from '@/frontend/components/auth/EmailVerifyNotice';
import { updateUser as dbUpdateUser } from '@/frontend/data/client';
import {
  Mountain,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';

import { profileSchema, changePasswordFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { nameChars } from '@/frontend/lib/inputFilters';
export default function SettingsPage() {
  const { currentUser, loading, logout, updateUser } = useAppAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const profileV = useFormValidation(profileSchema.pick({ name: true }), { name });
  const passwordV = useFormValidation(changePasswordFormSchema, { currentPassword, newPassword, confirmPassword });

  // Notifications
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [bookingUpdates, setBookingUpdates] = useState(true);

  // Sync local state once user loads
  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setEmail(currentUser.email || '');
    }
  }, [currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !profileV.submit()) return;
    // Email changes need verification, so only the name is saved for now.
    const saved = await dbUpdateUser(currentUser.id, { name });
    if (saved) updateUser({ ...currentUser, ...saved });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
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

  if (loading) return (
    <div className="min-h-screen bg-sand flex items-center justify-center">
      <div className="text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-forest mx-auto mb-3">
          <Mountain className="w-6 h-6 text-moss" />
        </div>
        <p className="text-sm font-semibold text-forest">Loading</p>
      </div>
    </div>
  );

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
                  { label: 'Email notifications', desc: 'Receive booking confirmations and updates via email.', value: emailNotifs, setter: setEmailNotifs },
                  { label: 'Booking status updates', desc: 'Get notified when your booking status changes.', value: bookingUpdates, setter: setBookingUpdates },
                ].map(({ label, desc, value, setter }) => (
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
                      onClick={() => setter(!value)}
                      className={`tap relative h-[22px] w-10 rounded-full transition-colors shrink-0 mt-0.5 ${value ? 'bg-forest' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute phone:left-0 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
