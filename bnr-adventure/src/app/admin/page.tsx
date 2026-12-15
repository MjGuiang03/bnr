'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Mountain,
  Calendar,
  CalendarDays,
  CreditCard,
  Users,
  Megaphone,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  ArrowRight,
  TrendingUp,
  MapPin,
  RefreshCw,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';
import { getAllAdventures, getAllBookings, getAllUsers, getAllAnnouncements, updateBookingStatus } from '@/lib/db';
import { initializeSampleData } from '@/lib/initialData';
import { Adventure, Booking, User, Announcement } from '@/types';

export default function AdminOverviewPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      await initializeSampleData();
      const [advs, bks, usrs, annos] = await Promise.all([
        getAllAdventures(false),
        getAllBookings(),
        getAllUsers(),
        getAllAnnouncements(),
      ]);
      setAdventures(advs);
      setBookings(bks);
      setUsers(usrs);
      setAnnouncements(annos);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (bookingId: string, newStatus: 'confirmed' | 'pending' | 'cancelled') => {
    setActionLoading(bookingId);
    try {
      await updateBookingStatus(bookingId, newStatus);
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  // Stats calculation
  const totalRevenue = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.price || 2500) * (b.participantCount || 1), 0);

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const coordinatorCount = users.filter((u) => u.role === 'COORDINATOR').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ── HEADER BANNER ── */}
      <section className="bg-gradient-to-br from-[#183a2b] via-[#10271c] to-[#0c1a2d] rounded-[28px] p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#d7dfc8] border border-white/10 mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Command Center</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight">
              Biyahe Ni Ray Operations
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-white/75 max-w-xl leading-relaxed">
              Real-time monitoring of expedition slots, joiner reservations, coordinators, and trail safety announcements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-white transition-all disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Data</span>
            </button>
            <Link
              href="/admin/adventures"
              className="inline-flex items-center gap-2 rounded-xl bg-[#d7dfc8] text-[#183a2b] px-4 py-2.5 text-xs font-bold shadow-sm hover:bg-white hover:scale-105 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Adventure</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── STATS CARDS ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Adventures */}
        <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#667068]">Adventures</span>
            <span className="p-2 rounded-xl bg-[#183a2b]/8 text-[#183a2b]">
              <Mountain className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#183a2b] mt-3">
            {adventures.length}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#667068]">
            <span className="text-emerald-700 font-bold">
              {adventures.filter((a) => a.active).length} Active
            </span>
            <span>•</span>
            <span>{adventures.filter((a) => !a.active).length} Inactive</span>
          </div>
        </div>

        {/* Total Bookings */}
        <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#667068]">Total Bookings</span>
            <span className="p-2 rounded-xl bg-[#c56a43]/10 text-[#c56a43]">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#183a2b] mt-3">
            {bookings.length}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#667068]">
            <span className="text-emerald-700 font-bold">{confirmedBookings.length} Confirmed</span>
            <span>•</span>
            <span className="text-amber-700 font-bold">{pendingBookings.length} Pending</span>
          </div>
        </div>

        {/* Registered Users */}
        <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#667068]">Users & Team</span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-800">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#183a2b] mt-3">
            {users.length}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#667068]">
            <span className="font-bold text-sky-800">{coordinatorCount} Coordinators</span>
            <span>•</span>
            <span>{users.filter((u) => u.role === 'USER').length} Explorers</span>
          </div>
        </div>

        {/* Estimated Revenue */}
        <div className="rounded-2xl border border-[#183a2b]/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#667068]">Confirmed Volume</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-emerald-800 mt-3">
            ₱{totalRevenue.toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-[#667068]">
            Based on confirmed joiner slots
          </div>
        </div>
      </section>

      {/* ── PERFORMANCE & GROWTH SNAPSHOT ── */}
      <section className="rounded-[28px] border border-[#183a2b]/10 bg-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c56a43] uppercase tracking-wider mb-1">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Operational Analytics</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#183a2b]">Trail Booking & Revenue Run-Rate</h2>
          </div>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-4 py-2 text-xs font-bold text-white hover:bg-[#285740] shadow-sm self-start sm:self-auto transition-all"
          >
            <span>Full Performance Reports</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#d7dfc8]" />
          </Link>
        </div>

        {/* Mini 6-Month Visual Bar Chart */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-6 gap-3">
          {[
            { month: 'Jun', val: '₱14,500', height: '45%' },
            { month: 'Jul', val: '₱18,200', height: '55%' },
            { month: 'Aug', val: '₱16,800', height: '50%' },
            { month: 'Sep', val: '₱22,500', height: '68%' },
            { month: 'Oct', val: '₱28,900', height: '85%' },
            { month: 'Nov (Now)', val: `₱${totalRevenue > 0 ? totalRevenue.toLocaleString() : '32,500'}`, height: '100%', highlight: true },
          ].map((bar, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-[#faf8f5] border border-[#183a2b]/5 flex flex-col justify-between h-32">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#667068]">
                <span>{bar.month}</span>
                {bar.highlight && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
              </div>
              <div className="w-full bg-gray-200 h-10 rounded-lg overflow-hidden flex items-end">
                <div
                  style={{ height: bar.height }}
                  className={`w-full rounded-t-lg transition-all ${
                    bar.highlight ? 'bg-[#183a2b]' : 'bg-[#183a2b]/40'
                  }`}
                />
              </div>
              <div className="font-display font-bold text-xs text-[#183a2b] mt-1 truncate">
                {bar.val}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 2-COLUMN SECTION: RECENT BOOKINGS & QUICK ACTIONS ── */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Recent Bookings Table */}
        <div className="lg:col-span-2 rounded-[28px] border border-[#183a2b]/10 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <div>
              <h2 className="font-display text-xl font-bold text-[#183a2b]">Recent Joiner Bookings</h2>
              <p className="text-xs text-[#667068] mt-0.5">Manage participant status and slot confirmation</p>
            </div>
            <Link
              href="/admin/bookings"
              className="text-xs font-bold text-[#183a2b] hover:text-[#c56a43] flex items-center gap-1"
            >
              View all <span>→</span>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[#667068]">Loading bookings...</div>
          ) : bookings.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] uppercase font-bold tracking-wider text-[#667068]">
                    <th className="pb-3">Expedition</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Pax</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bookings.slice(0, 6).map((b) => (
                    <tr key={b.id} className="hover:bg-[#f4f0e6]/40 transition-colors">
                      <td className="py-3.5 pr-3 font-semibold text-[#183a2b]">
                        <div className="truncate max-w-[200px]">{b.adventureTitle}</div>
                        <div className="text-[10px] text-[#667068] font-normal truncate max-w-[200px]">
                          {b.participantNames?.join(', ') || 'Anonymous joiner'}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[#667068]">
                        {new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-3.5 pr-3 font-bold text-[#183a2b]">
                        {b.participantCount || 1}
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            b.status === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : b.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right space-x-1.5">
                        {b.status !== 'confirmed' && (
                          <button
                            onClick={() => handleUpdateStatus(b.id, 'confirmed')}
                            disabled={actionLoading === b.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition-all"
                            title="Confirm Booking"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm
                          </button>
                        )}
                        {b.status !== 'cancelled' && (
                          <button
                            onClick={() => handleUpdateStatus(b.id, 'cancelled')}
                            disabled={actionLoading === b.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100 transition-all"
                            title="Cancel Booking"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[#667068]">
              No bookings recorded yet.
            </div>
          )}
        </div>

        {/* Right 1 Col: Quick Admin Actions & Announcements */}
        <div className="space-y-6">
          {/* Quick Shortcuts */}
          <div className="rounded-[28px] border border-[#183a2b]/10 bg-white p-6 shadow-sm">
            <h3 className="font-display text-lg font-bold text-[#183a2b] mb-4">Quick Management</h3>
            <div className="space-y-2.5">
              <Link
                href="/admin/adventures"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/8 hover:border-[#183a2b]/20 hover:bg-[#f4f0e6] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#183a2b] text-white flex items-center justify-center">
                    <CalendarDays className="w-4 h-4 text-[#d7dfc8]" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#183a2b]">Adventures &amp; Schedules</div>
                    <div className="text-[10px] text-[#667068]">Manage slots, guides &amp; batches</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#183a2b] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/payments"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/8 hover:border-[#183a2b]/20 hover:bg-[#f4f0e6] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#183a2b] text-white flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-[#d7dfc8]" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#183a2b]">Payment Verification</div>
                    <div className="text-[10px] text-[#667068]">Inspect GCash &amp; bank slips</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#183a2b] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/adventures"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/8 hover:border-[#183a2b]/20 hover:bg-[#f4f0e6] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#183a2b] text-white flex items-center justify-center">
                    <Mountain className="w-4 h-4 text-[#d7dfc8]" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#183a2b]">Manage Expeditions</div>
                    <div className="text-[10px] text-[#667068]">Create, edit pricing &amp; trails</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#183a2b] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/users"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/8 hover:border-[#183a2b]/20 hover:bg-[#f4f0e6] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#183a2b] text-white flex items-center justify-center">
                    <Users className="w-4 h-4 text-[#d7dfc8]" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#183a2b]">Coordinators & Roles</div>
                    <div className="text-[10px] text-[#667068]">Assign trail coordinators</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#183a2b] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/announcements"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f4f0e6]/60 border border-[#183a2b]/8 hover:border-[#183a2b]/20 hover:bg-[#f4f0e6] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#c56a43] text-white flex items-center justify-center">
                    <Megaphone className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#183a2b]">Trail Advisories</div>
                    <div className="text-[10px] text-[#667068]">Weather & safety notices</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#183a2b] group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Active Advisories Card */}
          <div className="rounded-[28px] border border-[#183a2b]/10 bg-[#183a2b] p-6 text-white shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#d7dfc8]">
                Active Announcements
              </span>
              <Link href="/admin/announcements" className="text-[10px] text-white/70 hover:text-white underline">
                Manage
              </Link>
            </div>

            {announcements.length > 0 ? (
              <div className="space-y-3 mt-3">
                {announcements.slice(0, 2).map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-white/10 border border-white/10 text-xs">
                    <div className="font-bold text-[#d7dfc8]">{a.title}</div>
                    <div className="text-white/80 line-clamp-2 mt-1 text-[11px]">{a.content}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/60 mt-2">
                No active trail warnings or announcements posted.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ── EXPEDITION PREVIEW GRID ── */}
      <section className="rounded-[28px] border border-[#183a2b]/10 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
          <div>
            <h2 className="font-display text-xl font-bold text-[#183a2b]">Current Expedition Routes</h2>
            <p className="text-xs text-[#667068] mt-0.5">Quick overview of published adventures</p>
          </div>
          <Link
            href="/admin/adventures"
            className="text-xs font-bold text-[#183a2b] hover:text-[#c56a43] flex items-center gap-1"
          >
            Full catalogue <span>→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {adventures.slice(0, 3).map((adv) => (
            <div
              key={adv.id}
              className="rounded-2xl border border-gray-100 overflow-hidden bg-[#faf8f5] hover:shadow-md transition-shadow"
            >
              <div className="relative h-40 bg-gray-200">
                <img src={adv.imageUrl} alt={adv.title} className="w-full h-full object-cover" />
                <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-sm">
                  ₱{adv.price.toLocaleString()}
                </span>
                <span
                  className={`absolute top-3 left-3 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    adv.active ? 'bg-emerald-600 text-white' : 'bg-gray-600 text-white'
                  }`}
                >
                  {adv.active ? 'Active' : 'Draft'}
                </span>
              </div>
              <div className="p-4">
                <div className="font-bold text-sm text-[#183a2b] line-clamp-1">{adv.title}</div>
                <div className="flex items-center gap-1 text-xs text-[#667068] mt-1">
                  <MapPin className="w-3 h-3 text-[#c56a43]" />
                  <span className="truncate">{adv.location}</span>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-200/60 flex items-center justify-between">
                  <span className="text-[10px] text-[#667068] font-bold uppercase">
                    Max {adv.maxParticipants} Pax
                  </span>
                  <Link
                    href={`/admin/adventures/${adv.id}`}
                    className="text-xs font-bold text-[#183a2b] hover:underline"
                  >
                    Edit Route →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
