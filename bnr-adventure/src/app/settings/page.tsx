'use client';

import { useState, useEffect } from 'react';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import { updateUser as dbUpdateUser } from '@/lib/db';
import {
  User as UserIcon,
  Mail,
  Lock,
  Mountain,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Bell,
} from 'lucide-react';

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
    if (!currentUser) return;
    const updated = { ...currentUser, name, email };
    updateUser(updated);
    await dbUpdateUser(currentUser.id, { name, email });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentUser) return;
    if (currentUser.password && currentPassword && currentUser.password !== currentPassword) {
      setPasswordError('Current password entered is incorrect.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    await dbUpdateUser(currentUser.id, { password: newPassword });
    const updated = { ...currentUser, password: newPassword };
    updateUser(updated);

    setPasswordSaved(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setPasswordSaved(false), 2500);
  };

  if (loading) return (
    <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
      <div className="text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-[#183a2b] mx-auto mb-3 animate-pulse">
          <Mountain className="w-6 h-6 text-[#d7dfc8]" />
        </div>
        <p className="text-sm font-semibold text-[#183a2b]">Loading...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f0e6] flex flex-col">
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
          <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

            {/* Page Header */}
            <div className="bg-gradient-to-br from-[#183a2b] to-[#10271c] rounded-[28px] p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="absolute right-0 top-0 w-64 h-64 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7dfc8]/80">Account Management</p>
                <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1">Settings</h1>
                <p className="mt-2 text-sm text-white/75">Manage your account details and preferences.</p>
              </div>
            </div>

            {/* ── Profile Info ── */}
            <section className="bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
              <div className="flex items-center gap-3 px-6 py-4 border-b border-[#183a2b]/10 bg-[#f4f0e6]/60">
                <UserIcon className="w-4 h-4 text-[#c56a43]" />
                <h2 className="font-display font-semibold text-base text-[#183a2b]">Profile Information</h2>
              </div>
              <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
                {profileSaved && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Profile updated successfully!
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">Full Name</label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/60 border border-[#183a2b]/20 text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f4f0e6]/60 border border-[#183a2b]/20 text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#f4f0e6]/60 rounded-xl px-4 py-3 border border-[#183a2b]/10 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#183a2b]">Member Role</span>
                    <span className="ml-3 px-2.5 py-0.5 rounded-full bg-[#183a2b]/10 text-[#183a2b] font-bold uppercase text-[10px]">
                      {currentUser?.role}
                    </span>
                  </div>
                  <div className="text-[#667068]">
                    ID: <span className="font-mono">{currentUser?.id?.slice(0, 8)}</span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button type="submit" className="rounded-full bg-[#183a2b] text-white px-6 py-2.5 text-xs font-bold hover:bg-[#204937] transition-all shadow-sm">
                    Save Profile
                  </button>
                </div>
              </form>
            </section>

            {/* ── Password ── */}
            <section className="bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
              <div className="flex items-center gap-3 px-6 py-4 border-b border-[#183a2b]/10 bg-[#f4f0e6]/60">
                <Lock className="w-4 h-4 text-[#c56a43]" />
                <h2 className="font-display font-semibold text-base text-[#183a2b]">Change Password</h2>
              </div>
              <form onSubmit={handleSavePassword} className="p-6 space-y-4">
                {passwordSaved && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Password changed successfully!
                  </div>
                )}
                {passwordError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />{passwordError}
                  </div>
                )}

                {[
                  { label: 'Current Password', value: currentPassword, setter: setCurrentPassword },
                  { label: 'New Password', value: newPassword, setter: setNewPassword },
                  { label: 'Confirm New Password', value: confirmPassword, setter: setConfirmPassword },
                ].map(({ label, value, setter }) => (
                  <div key={label}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#183a2b] mb-1.5">{label}</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPasswords ? 'text' : 'password'}
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#f4f0e6]/60 border border-[#183a2b]/20 text-sm text-[#183a2b] outline-none focus:border-[#183a2b] focus:ring-2 focus:ring-[#183a2b]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords(!showPasswords)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#183a2b] transition-colors"
                      >
                        {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex justify-end">
                  <button type="submit" className="rounded-full bg-[#183a2b] text-white px-6 py-2.5 text-xs font-bold hover:bg-[#204937] transition-all shadow-sm">
                    Update Password
                  </button>
                </div>
              </form>
            </section>

            {/* ── Notifications ── */}
            <section className="bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
              <div className="flex items-center gap-3 px-6 py-4 border-b border-[#183a2b]/10 bg-[#f4f0e6]/60">
                <Bell className="w-4 h-4 text-[#c56a43]" />
                <h2 className="font-display font-semibold text-base text-[#183a2b]">Notifications</h2>
              </div>
              <div className="p-6 space-y-4">
                {[
                  { label: 'Email Notifications', desc: 'Receive booking confirmations and updates via email.', value: emailNotifs, setter: setEmailNotifs },
                  { label: 'Booking Status Updates', desc: 'Get notified when your booking status changes.', value: bookingUpdates, setter: setBookingUpdates },
                ].map(({ label, desc, value, setter }) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-2 border-b border-[#183a2b]/8 last:border-0">
                    <div>
                      <p className="text-sm font-semibold text-[#183a2b]">{label}</p>
                      <p className="text-xs text-[#667068] mt-0.5">{desc}</p>
                    </div>
                    <button
                      onClick={() => setter(!value)}
                      className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 mt-0.5 ${value ? 'bg-[#183a2b]' : 'bg-gray-300'}`}
                      style={{ height: '22px', width: '40px' }}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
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
