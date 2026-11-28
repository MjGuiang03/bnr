'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Users,
  Mountain,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Trash2,
  Calendar,
  X,
  UserCheck
} from 'lucide-react';
import {
  getAllDepartureBatches,
  createDepartureBatch,
  updateDepartureBatch,
  deleteDepartureBatch,
  getAllAdventures,
  getAllUsers,
} from '@/lib/db';
import { DepartureBatch, Adventure, User } from '@/types';

export default function AdminSchedulesPage() {
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAdventureId, setSelectedAdventureId] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState('');
  const [maxCapacity, setMaxCapacity] = useState(15);
  const [rate, setRate] = useState(2500);

  const loadData = async () => {
    setLoading(true);
    try {
      const [batchList, advList, userList] = await Promise.all([
        getAllDepartureBatches(),
        getAllAdventures(false),
        getAllUsers(),
      ]);
      setBatches(batchList);
      setAdventures(advList);
      const staff = userList.filter((u) => u.role === 'COORDINATOR' || u.role === 'ADMIN');
      setCoordinators(staff);

      if (advList.length > 0 && !selectedAdventureId) {
        setSelectedAdventureId(advList[0].id);
        setRate(advList[0].price);
      }
      if (staff.length > 0 && !selectedCoordinatorId) {
        setSelectedCoordinatorId(staff[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdventureChange = (advId: string) => {
    setSelectedAdventureId(advId);
    const adv = adventures.find((a) => a.id === advId);
    if (adv) {
      setRate(adv.price);
      setMaxCapacity(adv.maxParticipants || 15);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdventureId || !departureDate || !returnDate || !selectedCoordinatorId) {
      alert('Please fill out all required schedule fields.');
      return;
    }

    const adv = adventures.find((a) => a.id === selectedAdventureId);
    const coord = coordinators.find((c) => c.id === selectedCoordinatorId);

    try {
      await createDepartureBatch({
        adventureId: selectedAdventureId,
        adventureTitle: adv?.title || 'Expedition Route',
        departureDate,
        returnDate,
        coordinatorId: selectedCoordinatorId,
        coordinatorName: coord?.name || 'Trail Coordinator',
        maxCapacity: Number(maxCapacity),
        price: Number(rate),
        status: 'open',
      });

      setIsModalOpen(false);
      setDepartureDate('');
      setReturnDate('');
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to schedule departure batch.');
    }
  };

  const handleStatusChange = async (batchId: string, status: DepartureBatch['status']) => {
    setActionLoading(batchId);
    try {
      await updateDepartureBatch(batchId, { status });
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (batchId: string) => {
    if (!confirm('Are you sure you want to remove this departure batch?')) return;
    setActionLoading(batchId);
    try {
      await deleteDepartureBatch(batchId);
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = batches.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchSearch =
      !searchTerm ||
      b.adventureTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.coordinatorName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const countOpen = batches.filter((b) => b.status === 'open').length;
  const countSoldOut = batches.filter((b) => b.status === 'sold_out').length;
  const totalBookedSeats = batches.reduce((sum, b) => sum + (b.bookedSlots || 0), 0);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Trail Operations
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Departure Schedules &amp; Batches
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Organize scheduled weekend departure batches, assign certified mountain guides, and monitor slot capacities.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="p-2.5 rounded-full border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] transition-all shadow-sm"
            title="Refresh Schedules"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#d7dfc8]" />
            Schedule New Batch
          </button>
        </div>
      </div>

      {/* ── KPI METRICS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Total Batches</span>
            <CalendarDays className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {batches.length}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Scheduled departure dates</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Open for Booking</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-700">
            {countOpen}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Accepting hiker slots</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Total Slots Booked</span>
            <Users className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {totalBookedSeats}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Confirmed joiners</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Sold Out</span>
            <XCircle className="w-4 h-4 text-[#c56a43]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#c56a43]">
            {countSoldOut}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Van &amp; permit quota reached</p>
        </div>
      </div>

      {/* ── FILTER & SEARCH ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-[#183a2b]/10 shadow-sm w-fit">
          {[
            { id: 'all', label: `All (${batches.length})` },
            { id: 'open', label: `Open (${countOpen})` },
            { id: 'almost_full', label: 'Almost Full' },
            { id: 'sold_out', label: `Sold Out (${countSoldOut})` },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                statusFilter === id
                  ? 'bg-[#183a2b] text-white shadow-sm'
                  : 'text-[#667068] hover:text-[#183a2b]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667068]" />
          <input
            type="text"
            placeholder="Search expedition, guide..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-[#183a2b]/15 bg-white text-xs text-[#183a2b] placeholder-[#667068] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
          />
        </div>
      </div>

      {/* ── BATCH CARDS GRID ── */}
      {loading ? (
        <div className="py-20 text-center text-xs font-semibold text-[#667068]">
          Loading departure schedules...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-16 text-center shadow-sm">
          <CalendarDays className="w-12 h-12 text-[#183a2b]/30 mx-auto mb-3" />
          <h3 className="font-display text-xl font-bold text-[#183a2b]">No Scheduled Batches Found</h3>
          <p className="text-xs text-[#667068] mt-1 mb-6">
            Schedule a weekend departure batch to begin accepting reservations for this trail.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4 text-[#d7dfc8]" />
            Schedule First Batch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((batch) => {
            const occupancyPct = Math.round(((batch.bookedSlots || 0) / batch.maxCapacity) * 100);
            const isFull = occupancyPct >= 100 || batch.status === 'sold_out';

            return (
              <div
                key={batch.id}
                className="bg-white rounded-3xl border border-[#183a2b]/10 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43]">
                      Batch #{batch.id.slice(-6)}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        batch.status === 'open'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : batch.status === 'almost_full'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : batch.status === 'sold_out'
                          ? 'bg-rose-50 text-rose-800 border-rose-300'
                          : 'bg-gray-100 text-gray-700 border-gray-300'
                      }`}
                    >
                      {batch.status.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#183a2b] mb-1 leading-snug">
                    {batch.adventureTitle}
                  </h3>

                  {/* Dates */}
                  <div className="flex items-center gap-2 text-xs text-[#667068] mb-4">
                    <Calendar className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                    <span>
                      {new Date(batch.departureDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' – '}
                      {new Date(batch.returnDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {/* Guide info */}
                  <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#f4f0e6]/50 border border-[#183a2b]/10 mb-4 text-xs">
                    <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="text-[10px] text-[#667068] uppercase font-bold block leading-none">
                        Assigned Guide
                      </span>
                      <span className="font-semibold text-[#183a2b]">{batch.coordinatorName}</span>
                    </div>
                  </div>

                  {/* Slot Capacity Progress */}
                  <div className="space-y-1.5 mb-6">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#667068] flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#183a2b]" /> Slot Occupancy:
                      </span>
                      <span className="font-bold text-[#183a2b]">
                        {batch.bookedSlots || 0} / {batch.maxCapacity} ({occupancyPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#f4f0e6] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isFull ? 'bg-rose-600' : occupancyPct >= 75 ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="pt-4 border-t border-[#183a2b]/10 flex items-center justify-between">
                  <div className="font-display font-bold text-base text-[#183a2b]">
                    ₱{batch.price.toLocaleString()}
                    <span className="text-[10px] font-normal text-[#667068] block">per explorer</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={batch.status}
                      disabled={actionLoading === batch.id}
                      onChange={(e) => handleStatusChange(batch.id, e.target.value as any)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#183a2b]/15 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none"
                    >
                      <option value="open">Open</option>
                      <option value="almost_full">Almost Full</option>
                      <option value="sold_out">Sold Out</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>

                    <button
                      type="button"
                      disabled={actionLoading === batch.id}
                      onClick={() => handleDelete(batch.id)}
                      className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete batch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── CREATE BATCH MODAL ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block">
                  New Departure Date
                </span>
                <h3 className="text-xl font-display font-bold text-[#183a2b]">
                  Schedule Expedition Batch
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-4">
              {/* Adventure Route Picker */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Select Adventure Route *
                </label>
                <select
                  required
                  value={selectedAdventureId}
                  onChange={(e) => handleAdventureChange(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                >
                  {adventures.map((adv) => (
                    <option key={adv.id} value={adv.id}>
                      {adv.title} (₱{adv.price.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Departure Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Return Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>
              </div>

              {/* Coordinator */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Assigned Lead Guide / Coordinator *
                </label>
                <select
                  required
                  value={selectedCoordinatorId}
                  onChange={(e) => setSelectedCoordinatorId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                >
                  {coordinators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Capacity and Rate */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Max Slot Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={maxCapacity}
                    onChange={(e) => setMaxCapacity(Number(e.target.value))}
                    className="w-full px-4 py-2 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                    Price Rate (₱)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="50"
                    required
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="w-full px-4 py-2 rounded-2xl border border-[#183a2b]/20 bg-white text-xs font-semibold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#183a2b]/20 text-xs font-bold text-[#183a2b] hover:bg-[#183a2b]/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
                >
                  Schedule Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
