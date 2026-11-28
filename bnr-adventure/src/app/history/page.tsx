'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import {
  Calendar,
  Users,
  Mountain,
  CheckCircle2,
  XCircle,
  Clock,
  History as HistoryIcon,
  Filter,
  AlertCircle,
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

export default function HistoryPage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'confirmed' | 'pending' | 'cancelled'>('all');

  useEffect(() => {
    if (!currentUser) return;
    setError(null);
    fetch(`/api/bookings?userId=${currentUser.id}`)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load history');
        return r.json();
      })
      .then((data) => {
        setBookings(Array.isArray(data) ? data : []);
        setLoadingBookings(false);
      })
      .catch((e) => {
        setError('Unable to load your booking history at the moment.');
        setLoadingBookings(false);
      });
  }, [currentUser]);

  const sortedBookings = [...bookings].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const filtered = filterStatus === 'all'
    ? sortedBookings
    : sortedBookings.filter((b) => b.status === filterStatus);

  const statusConfig = {
    confirmed: { label: 'Confirmed', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2, dot: 'bg-emerald-500' },
    pending:   { label: 'Pending',   bg: 'bg-amber-100 text-amber-800 border-amber-300',       icon: Clock,         dot: 'bg-amber-400' },
    cancelled: { label: 'Cancelled', bg: 'bg-rose-100 text-rose-800 border-rose-300',           icon: XCircle,       dot: 'bg-rose-400' },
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
              <div className="relative z-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7dfc8]/80">Your Trail Records</p>
                <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1">Booking History</h1>
                <p className="mt-2 text-sm text-white/75">
                  {bookings.length} total reservation{bookings.length !== 1 ? 's' : ''} on record
                </p>

                {/* Summary Stats */}
                <div className="mt-5 flex flex-wrap gap-4">
                  {(['confirmed', 'pending', 'cancelled'] as const).map((s) => {
                    const count = bookings.filter((b) => b.status === s).length;
                    const cfg = statusConfig[s];
                    return (
                      <div key={s} className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 border border-white/15 text-xs">
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`}></span>
                        <span className="text-white/90 font-medium capitalize">{s}: <strong>{count}</strong></span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#183a2b]/70 flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5" /> Filter:
              </span>
              {(['all', 'confirmed', 'pending', 'cancelled'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all capitalize ${
                    filterStatus === s
                      ? 'bg-[#183a2b] text-white shadow-md'
                      : 'bg-white text-[#183a2b] border border-[#183a2b]/15 hover:bg-white/80'
                  }`}
                >
                  {s} {s !== 'all' && `(${bookings.filter(b => b.status === s).length})`}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-6 flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Timeline */}
            {loadingBookings ? (
              <div className="py-16 text-center text-sm text-[#667068]">Loading history...</div>
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-12 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#183a2b]/8 flex items-center justify-center mx-auto mb-4">
                  <HistoryIcon className="w-7 h-7 text-[#183a2b]/40" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#183a2b]">No records found</h3>
                <p className="text-xs text-[#667068] mt-2 mb-6">No expedition reservations match this filter.</p>
                <Link
                  href="/adventures"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  Explore Available Expeditions
                </Link>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-5 top-0 bottom-0 w-px bg-[#183a2b]/10 hidden sm:block" />

                <div className="space-y-4">
                  {filtered.map((booking) => {
                    const cfg = statusConfig[booking.status];
                    const StatusIcon = cfg.icon;
                    return (
                      <div key={booking.id} className="sm:pl-14 relative">
                        {/* Timeline dot */}
                        <div className={`absolute left-3.5 top-5 w-3 h-3 rounded-full border-2 border-white ${cfg.dot} hidden sm:block`} />

                        <Link
                          href={`/bookings/${booking.id}`}
                          className="group block bg-white rounded-2xl border border-[#183a2b]/10 p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-[#183a2b]/25 transition-all"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cfg.bg}`}>
                                  <StatusIcon className="w-3 h-3" />
                                  {cfg.label}
                                </span>
                                <span className="text-[10px] text-[#667068] font-mono">#{booking.id.slice(0, 8)}</span>
                              </div>

                              <h3 className="font-display text-lg font-semibold text-[#183a2b] group-hover:text-[#285740] transition-colors">
                                {booking.adventureTitle}
                              </h3>

                              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#667068]">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-[#c56a43]" />
                                  {new Date(booking.date).toLocaleDateString('en-US', {
                                    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
                                  })}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-[#183a2b]/50" />
                                  {booking.participantCount} participant{booking.participantCount > 1 ? 's' : ''}
                                </span>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                              <div className="text-right">
                                <p className="text-[10px] uppercase tracking-wider text-[#667068] font-bold">Booked on</p>
                                <p className="text-xs font-semibold text-[#183a2b] mt-0.5">
                                  {new Date(booking.createdAt).toLocaleDateString('en-US', {
                                    month: 'short', day: 'numeric', year: 'numeric'
                                  })}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#183a2b] group-hover:translate-x-1 transition-transform mt-2">
                                View <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
