'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import {
  User as UserIcon,
  Mountain,
  Shield,
  Settings,
  ArrowRight,
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
} from 'lucide-react';

interface Booking {
  id: string;
  adventureTitle: string;
  participantCount: number;
  date: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  paymentStatus?: string;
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

  // Same single-status rules as My bookings and the voucher page.
  const statusOf = (b: Booking) =>
    b.status === 'cancelled'
      ? 'cancelled'
      : b.status === 'confirmed' || b.paymentStatus === 'verified'
      ? 'confirmed'
      : b.paymentStatus === 'payment_submitted'
      ? 'under_review'
      : 'awaiting_deposit';

  const statusConfig = {
    confirmed:        { label: 'Confirmed',            color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    under_review:     { label: 'Payment under review', color: 'bg-amber-100 text-amber-800 border-amber-300' },
    awaiting_deposit: { label: 'Awaiting deposit',     color: 'bg-clay/10 text-clay border-clay/30' },
    cancelled:        { label: 'Cancelled',            color: 'bg-rose-100 text-rose-800 border-rose-300' },
  };

  const confirmed = bookings.filter((b) => statusOf(b) === 'confirmed').length;
  const pending   = bookings.filter((b) => ['under_review', 'awaiting_deposit'].includes(statusOf(b))).length;
  const cancelled = bookings.filter((b) => statusOf(b) === 'cancelled').length;

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const memberSince = currentUser?.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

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
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 phone:px-4 phone:pb-4 phone:pt-0 phone:space-y-6">

            {/* Who you are */}
            <section className="bleed bg-forest rounded-2xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center gap-5 phone:flex-row phone:flex-wrap phone:items-center phone:gap-4 phone:px-4 phone:pb-6 phone:pt-2">
              <div className="w-16 h-16 rounded-2xl bg-white/10 grid place-items-center shrink-0 font-display text-2xl font-semibold text-moss">
                {currentUser?.name?.trim().charAt(0).toUpperCase() || <UserIcon className="w-8 h-8" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight truncate">{currentUser?.name}</h1>
                  {currentUser?.role === 'ADMIN' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-semibold text-moss">
                      <Shield className="w-3 h-3" /> Admin
                    </span>
                  )}
                </div>
                <p className="text-sm text-white/70 mt-1 truncate">{currentUser?.email}</p>
                {memberSince && <p className="text-xs text-white/50 mt-1">Member since {memberSince}</p>}
              </div>
              <Link
                href="/settings"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20 transition-colors self-start sm:self-auto phone:hidden"
              >
                <Settings className="w-3.5 h-3.5" /> Edit profile
              </Link>
            </section>

            {/* Booking counts */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 bg-white rounded-2xl border border-forest/10 divide-x divide-y sm:divide-y-0 divide-forest/10 overflow-hidden">
              {[
                { label: 'Total bookings', value: bookings.length, dot: 'bg-forest' },
                { label: 'Confirmed',      value: confirmed,       dot: 'bg-emerald-600' },
                { label: 'Awaiting payment', value: pending,       dot: 'bg-amber-500' },
                { label: 'Cancelled',      value: cancelled,       dot: 'bg-rose-500' },
              ].map(({ label, value, dot }) => (
                <div key={label} className="p-5 phone:px-4 phone:py-3">
                  <dt className="flex items-center gap-1.5 text-xs text-muted">
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} /> {label}
                  </dt>
                  <dd className="font-display text-2xl font-semibold text-forest tabular-nums mt-1">{value}</dd>
                </div>
              ))}
            </dl>

            {/* Recent bookings */}
            <section className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-forest/10">
                <h2 className="font-display font-semibold text-base text-forest">Recent bookings</h2>
                {recentBookings.length > 0 && (
                  <Link href="/my-bookings" className="text-xs font-semibold text-forest hover:text-clay transition-colors">
                    View all
                  </Link>
                )}
              </div>

              {loadingBookings ? (
                <div className="py-10 text-center text-xs text-muted">Loading…</div>
              ) : recentBookings.length === 0 ? (
                <div className="py-10 text-center">
                  <Mountain className="w-8 h-8 text-forest/25 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-forest">No bookings yet</p>
                  <Link
                    href="/home"
                    className="mt-4 inline-flex px-5 py-2.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors"
                  >
                    Find a trip
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-forest/10">
                  {recentBookings.map((b) => {
                    const cfg = statusConfig[statusOf(b)];
                    return (
                      <li key={b.id}>
                        <Link
                          href={`/bookings/${b.id}`}
                          className="group flex items-center gap-4 px-5 sm:px-6 py-3.5 hover:bg-sand/50 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-forest truncate">{b.adventureTitle}</p>
                            <p className="text-xs text-muted mt-0.5">
                              {new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              <span className="mx-1.5 text-forest/30" aria-hidden="true">·</span>
                              {b.participantCount} {b.participantCount > 1 ? 'joiners' : 'joiner'}
                            </p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${cfg.color}`}>
                            {cfg.label}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-forest/30 group-hover:text-forest transition-colors shrink-0" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Phone: what the desktop sidebar holds besides the tabs */}
            <nav aria-label="Account" className="hidden phone:block overflow-hidden rounded-2xl border border-forest/10 bg-white">
              <ul className="divide-y divide-forest/10 text-base font-medium text-forest">
                {[
                  { href: '/settings', label: 'Edit profile & settings', icon: Settings },
                  { href: '/notifications', label: 'Notifications', icon: Bell },
                  { href: '/support', label: 'Help & support', icon: HelpCircle },
                  ...(currentUser?.role === 'ADMIN' ? [{ href: '/admin', label: 'Admin console', icon: Shield }] : []),
                ].map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-[52px] items-center gap-3.5 px-4">
                      <Icon className="h-5 w-5 text-muted" />
                      <span className="flex-1">{label}</span>
                      <ChevronRight className="h-5 w-5 text-forest/30" />
                    </Link>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={logout} className="flex min-h-[52px] w-full items-center gap-3.5 px-4 text-rose-700">
                    <LogOut className="h-5 w-5" />
                    Sign out
                  </button>
                </li>
              </ul>
            </nav>

          </main>
        </div>
      </div>
    </div>
  );
}
