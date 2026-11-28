'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import { Booking } from '@/types';
import {
  Calendar,
  Users,
  Mountain,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ArrowRight,
  Compass,
} from 'lucide-react';


export default function MyBookingsPage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'all'>('active');

  useEffect(() => {
    if (!currentUser) return;
    fetch(`/api/bookings?userId=${currentUser.id}`)
      .then((r) => r.json())
      .then((data) => { setBookings(Array.isArray(data) ? data : []); setLoadingBookings(false); })
      .catch(() => { setError('Failed to load bookings.'); setLoadingBookings(false); });
  }, [currentUser]);

  const activeBookings = bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending');
  const displayed = activeTab === 'active' ? activeBookings : bookings;

  const statusConfig = {
    confirmed: { label: 'Confirmed', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2, iconColor: 'text-emerald-600' },
    pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-800 border-amber-300',   icon: Clock,          iconColor: 'text-amber-500' },
    cancelled: { label: 'Cancelled', color: 'bg-rose-100 text-rose-800 border-rose-300',       icon: XCircle,        iconColor: 'text-rose-500' },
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
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

            {/* Page Header */}
            <div className="bg-gradient-to-br from-[#183a2b] to-[#10271c] rounded-[28px] p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="absolute right-0 top-0 w-64 h-64 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7dfc8]/80">Your Trail Log</p>
                  <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1">My Bookings</h1>
                  <p className="mt-2 text-sm text-white/75">
                    {activeBookings.length} active · {bookings.length} total
                  </p>
                </div>
                <Link
                  href="/adventures"
                  className="inline-flex items-center gap-2 rounded-full bg-[#d7dfc8] text-[#183a2b] px-5 py-2.5 text-xs font-bold hover:bg-white transition-all self-start sm:self-auto"
                >
                  <Compass className="w-4 h-4" /> Book New Trail
                </Link>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-white rounded-2xl p-1 border border-[#183a2b]/10 w-fit shadow-sm">
              {(['active', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                    activeTab === tab
                      ? 'bg-[#183a2b] text-white shadow-sm'
                      : 'text-[#667068] hover:text-[#183a2b]'
                  }`}
                >
                  {tab === 'active' ? `Active (${activeBookings.length})` : `All (${bookings.length})`}
                </button>
              ))}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />{error}
              </div>
            )}

            {/* Bookings List */}
            {loadingBookings ? (
              <div className="py-16 text-center text-sm text-[#667068]">Loading your bookings...</div>
            ) : displayed.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-14 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#183a2b]/8 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-7 h-7 text-[#183a2b]/40" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#183a2b]">
                  {activeTab === 'active' ? 'No active bookings' : 'No bookings yet'}
                </h3>
                <p className="text-xs text-[#667068] mt-2 max-w-xs mx-auto">
                  {activeTab === 'active'
                    ? 'You have no upcoming or confirmed trips at the moment.'
                    : "You haven't booked any adventures yet."}
                </p>
                <Link
                  href="/home"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#183a2b] text-white px-5 py-2.5 text-xs font-bold hover:bg-[#204937] transition-all"
                >
                  Discover Adventures
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {displayed.map((booking) => {
                  const cfg = statusConfig[booking.status];
                  const StatusIcon = cfg.icon;
                  return (
                    <Link
                      key={booking.id}
                      href={`/bookings/${booking.id}`}
                      className="group block bg-white rounded-2xl border border-[#183a2b]/10 p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-[#183a2b]/25 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <StatusIcon className={`w-4 h-4 shrink-0 ${cfg.iconColor}`} />
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cfg.color}`}>
                              {cfg.label}
                            </span>
                            {booking.paymentStatus === 'payment_submitted' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                Slip Under Review
                              </span>
                            )}
                            {booking.paymentStatus === 'verified' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Deposit Verified
                              </span>
                            )}
                            {(!booking.paymentStatus || booking.paymentStatus === 'unpaid') && booking.status !== 'cancelled' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#c56a43]/10 text-[#c56a43] border border-[#c56a43]/20">
                                Deposit Pending
                              </span>
                            )}
                            <span className="text-[10px] text-[#667068] font-mono ml-auto">#{booking.id.slice(0, 8)}</span>
                          </div>

                          <h3 className="font-display text-lg sm:text-xl font-semibold text-[#183a2b] leading-snug group-hover:text-[#285740] transition-colors">
                            {booking.adventureTitle}
                          </h3>

                          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[#667068]">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#c56a43]" />
                              {new Date(booking.date).toLocaleDateString('en-US', {
                                weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
                              })}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-[#183a2b]/60" />
                              {booking.participantCount} participant{booking.participantCount > 1 ? 's' : ''}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#183a2b]/60" />
                              Booked {new Date(booking.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100 shrink-0">
                          <div className="text-right">
                            <div className="text-[10px] uppercase font-bold text-[#667068]">Total Paid</div>
                            <div className="font-display font-bold text-lg text-[#183a2b]">
                              ₱{booking.price ? booking.price.toLocaleString() : '2,500'}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#183a2b] group-hover:translate-x-1 transition-transform mt-1">
                            Voucher <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
