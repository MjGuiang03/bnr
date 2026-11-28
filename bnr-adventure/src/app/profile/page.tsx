'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import {
  User as UserIcon,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Mountain,
  Shield,
  Settings,
  ArrowRight,
} from 'lucide-react';

interface Booking {
  id: string;
  adventureTitle: string;
  participantCount: number;
  date: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
}

export default function ProfilePage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    fetch(`/api/bookings?userId=${currentUser.id}`)
      .then((r) => r.json())
      .then((data) => { setBookings(Array.isArray(data) ? data : []); setLoadingBookings(false); })
      .catch(() => setLoadingBookings(false));
  }, [currentUser]);

  const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const pending   = bookings.filter((b) => b.status === 'pending').length;
  const cancelled = bookings.filter((b) => b.status === 'cancelled').length;

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const statusConfig = {
    confirmed: { label: 'Confirmed', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 },
    pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-800 border-amber-300',       icon: Clock },
    cancelled: { label: 'Cancelled', color: 'bg-rose-100 text-rose-800 border-rose-300',           icon: XCircle },
  };

  const memberSince = currentUser?.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'BNR Explorer';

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
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

            {/* Profile Card */}
            <div className="bg-gradient-to-br from-[#183a2b] to-[#10271c] rounded-[28px] p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-2xl pointer-events-none" />

              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-6">
                {/* Avatar */}
                <div className="w-20 h-20 rounded-2xl bg-white/10 border-2 border-white/20 flex items-center justify-center shrink-0">
                  <UserIcon className="w-10 h-10 text-[#d7dfc8]" />
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight">
                      {currentUser?.name}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-[#d7dfc8]">
                      {currentUser?.role}
                    </span>
                    {currentUser?.role === 'ADMIN' && (
                      <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-[10px] font-bold text-amber-300">
                        <Shield className="w-3 h-3" /> Admin
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-white/70">{currentUser?.email}</p>
                  <p className="text-xs text-white/50 mt-1">BNR Explorer · Member since {memberSince}</p>
                </div>

                <Link
                  href="/settings"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 transition-all self-start sm:self-auto"
                >
                  <Settings className="w-3.5 h-3.5" /> Edit Profile
                </Link>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total Bookings', value: bookings.length, color: 'text-[#183a2b]' },
                { label: 'Confirmed',      value: confirmed,        color: 'text-emerald-700' },
                { label: 'Pending',        value: pending,          color: 'text-amber-600' },
                { label: 'Cancelled',      value: cancelled,        color: 'text-rose-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white rounded-2xl p-5 border border-[#183a2b]/10 shadow-sm text-center">
                  <div className={`font-display text-3xl font-bold ${color}`}>{value}</div>
                  <div className="text-xs text-[#667068] font-medium mt-1">{label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Bookings */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#183a2b]/10 bg-[#f4f0e6]/60">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#c56a43]" />
                    <h2 className="font-display font-semibold text-sm text-[#183a2b]">Recent Bookings</h2>
                  </div>
                  <Link href="/my-bookings" className="text-xs font-bold text-[#183a2b] hover:text-[#c56a43] transition-colors">
                    View all →
                  </Link>
                </div>

                <div className="p-4">
                  {loadingBookings ? (
                    <div className="py-8 text-center text-xs text-[#667068]">Loading...</div>
                  ) : recentBookings.length === 0 ? (
                    <div className="py-8 text-center">
                      <Mountain className="w-8 h-8 text-[#183a2b]/25 mx-auto mb-2" />
                      <p className="text-xs text-[#667068]">No bookings yet. Start exploring!</p>
                      <Link href="/home" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#183a2b] hover:text-[#c56a43]">
                        Discover Adventures →
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentBookings.map((b) => {
                        const cfg = statusConfig[b.status];
                        const StatusIcon = cfg.icon;
                        return (
                          <Link
                            key={b.id}
                            href={`/bookings/${b.id}`}
                            className="group flex items-center gap-3 p-3 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/8 hover:border-[#183a2b]/25 hover:bg-[#f4f0e6] transition-all"
                          >
                            <div className="shrink-0">
                              <StatusIcon className="w-4 h-4 text-[#183a2b]/50 group-hover:text-[#183a2b]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[#183a2b] truncate group-hover:text-[#285740]">{b.adventureTitle}</p>
                              <p className="text-[10px] text-[#667068]">
                                {new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                {' · '}{b.participantCount} pax
                              </p>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border shrink-0 ${cfg.color}`}>
                              {cfg.label}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#183a2b]/40 group-hover:text-[#183a2b] group-hover:translate-x-0.5 transition-all" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Account Info Panel */}
              <div className="bg-white rounded-2xl border border-[#183a2b]/10 overflow-hidden shadow-sm">
                <div className="flex items-center gap-2 px-6 py-4 border-b border-[#183a2b]/10 bg-[#f4f0e6]/60">
                  <UserIcon className="w-4 h-4 text-[#c56a43]" />
                  <h2 className="font-display font-semibold text-sm text-[#183a2b]">Account Details</h2>
                </div>

                <div className="p-5 space-y-4">
                  {[
                    { label: 'Full Name',    value: currentUser?.name },
                    { label: 'Email',        value: currentUser?.email },
                    { label: 'Role',         value: currentUser?.role },
                    { label: 'Account ID',   value: currentUser?.id?.slice(0, 12) + '...' },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">{label}</p>
                      <p className="text-xs font-semibold text-[#183a2b] mt-0.5 truncate">{value || '—'}</p>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-[#183a2b]/10">
                    <Link
                      href="/settings"
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#183a2b] text-white text-xs font-bold hover:bg-[#204937] transition-all"
                    >
                      <Settings className="w-3.5 h-3.5" /> Manage Settings
                    </Link>
                  </div>
                </div>
              </div>
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}
