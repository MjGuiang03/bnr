'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { getAllBookings, updateBookingStatus } from '@/lib/db';
import { Booking } from '@/types';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending' | 'cancelled'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await getAllBookings();
      setBookings(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleStatusChange = async (bookingId: string, status: 'confirmed' | 'pending' | 'cancelled') => {
    setActionLoading(bookingId);
    try {
      await updateBookingStatus(bookingId, status);
      await loadBookings();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = bookings.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchSearch =
      !searchTerm ||
      b.adventureTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.participantNames && b.participantNames.some((p) => p.toLowerCase().includes(searchTerm.toLowerCase())));
    return matchStatus && matchSearch;
  });

  const countConfirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const countPending = bookings.filter((b) => b.status === 'pending').length;
  const countCancelled = bookings.filter((b) => b.status === 'cancelled').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">Reservations & Joiners</p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Manage Bookings
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Verify explorer payments, confirm expedition slots, and handle rescheduling or cancellations.
          </p>
        </div>

        <button
          onClick={loadBookings}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#183a2b]/20 px-4 py-2.5 text-xs font-bold text-[#183a2b] hover:bg-[#f4f0e6] transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* ── STATUS STATS STRIP ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            statusFilter === 'all' ? 'bg-[#183a2b] text-white border-[#183a2b]' : 'bg-white border-[#183a2b]/10 text-[#183a2b]'
          }`}
        >
          <div className="text-[10px] uppercase font-bold tracking-wider opacity-70">All Bookings</div>
          <div className="font-display text-2xl font-bold mt-1">{bookings.length}</div>
        </button>

        <button
          onClick={() => setStatusFilter('confirmed')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            statusFilter === 'confirmed' ? 'bg-emerald-800 text-white border-emerald-800' : 'bg-white border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Confirmed</div>
          <div className="font-display text-2xl font-bold mt-1">{countConfirmed}</div>
        </button>

        <button
          onClick={() => setStatusFilter('pending')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            statusFilter === 'pending' ? 'bg-amber-800 text-white border-amber-800' : 'bg-white border-amber-200 text-amber-800'
          }`}
        >
          <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Pending</div>
          <div className="font-display text-2xl font-bold mt-1">{countPending}</div>
        </button>

        <button
          onClick={() => setStatusFilter('cancelled')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            statusFilter === 'cancelled' ? 'bg-rose-800 text-white border-rose-800' : 'bg-white border-rose-200 text-rose-800'
          }`}
        >
          <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Cancelled</div>
          <div className="font-display text-2xl font-bold mt-1">{countCancelled}</div>
        </button>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="relative w-full bg-white p-3 rounded-2xl border border-[#183a2b]/10 shadow-sm">
        <Search className="w-4 h-4 text-[#667068] absolute left-6 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by adventure title, booking ID, or participant name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f4f0e6]/40 border border-[#183a2b]/15 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
        />
      </div>

      {/* ── TABLE ── */}
      <div className="rounded-[28px] border border-[#183a2b]/10 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-[#667068]">Loading booking entries...</div>
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] border-b border-[#183a2b]/10 text-[10px] uppercase font-bold tracking-wider text-[#667068]">
                <tr>
                  <th className="py-4 px-6">Expedition & Joiners</th>
                  <th className="py-4 px-4">Departure Date</th>
                  <th className="py-4 px-4">Participants</th>
                  <th className="py-4 px-4">Total Amount</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#f4f0e6]/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-sm text-[#183a2b]">{b.adventureTitle}</div>
                      <div className="text-[11px] text-[#667068] mt-0.5">
                        Joiners: <span className="font-medium text-[#183a2b]">{b.participantNames?.join(', ') || 'N/A'}</span>
                      </div>
                      <div className="text-[9px] font-mono text-gray-400 mt-0.5">
                        ID: {b.id}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#183a2b] font-medium">
                      {new Date(b.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 px-4 font-bold text-[#183a2b]">
                      {b.participantCount || 1} Pax
                    </td>
                    <td className="py-4 px-4 font-display font-bold text-sm text-[#183a2b]">
                      ₱{((b.price || 2500) * (b.participantCount || 1)).toLocaleString()}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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
                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleStatusChange(b.id, 'confirmed')}
                          disabled={actionLoading === b.id || b.status === 'confirmed'}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                            b.status === 'confirmed'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => handleStatusChange(b.id, 'pending')}
                          disabled={actionLoading === b.id || b.status === 'pending'}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                            b.status === 'pending'
                              ? 'bg-amber-600 text-white'
                              : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          Pending
                        </button>
                        <button
                          onClick={() => handleStatusChange(b.id, 'cancelled')}
                          disabled={actionLoading === b.id || b.status === 'cancelled'}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                            b.status === 'cancelled'
                              ? 'bg-rose-600 text-white'
                              : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                          }`}
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-[#667068]">
            No bookings found under this filter.
          </div>
        )}
      </div>
    </main>
  );
}
