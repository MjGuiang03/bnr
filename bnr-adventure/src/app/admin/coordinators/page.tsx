'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  AlertTriangle,
  UserCheck,
  ShieldAlert,
  Calendar,
  Mountain,
  Users,
  Sparkles,
  ExternalLink,
  ChevronDown,
  RefreshCw
} from 'lucide-react';
import {
  getAllDepartureBatches,
  getAllBookings,
  getAllWaivers,
  toggleBookingCheckIn,
  getAllAdventures,
} from '@/lib/db';
import { DepartureBatch, Booking, BookingWaiver, Adventure } from '@/types';

export default function CoordinatorManifestsPage() {
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [waivers, setWaivers] = useState<BookingWaiver[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [batchList, bookingList, waiverList, advList] = await Promise.all([
        getAllDepartureBatches(),
        getAllBookings(),
        getAllWaivers(),
        getAllAdventures(false),
      ]);
      setBatches(batchList);
      setBookings(bookingList);
      setWaivers(waiverList);
      setAdventures(advList);

      if (batchList.length > 0 && !selectedBatchId) {
        setSelectedBatchId(batchList[0].id);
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

  const activeBatch = batches.find((b) => b.id === selectedBatchId) || batches[0];
  const activeAdventure = adventures.find((a) => a.id === activeBatch?.adventureId);

  // Filter bookings for this batch/adventure
  const batchBookings = bookings.filter((b) => {
    if (b.status === 'cancelled') return false;
    if (b.batchId && activeBatch) return b.batchId === activeBatch.id;
    if (activeBatch) return b.adventureId === activeBatch.adventureId;
    return true;
  });

  const handleToggleCheckIn = async (bookingId: string, currentStatus?: boolean) => {
    setActionLoading(bookingId);
    try {
      await toggleBookingCheckIn(bookingId, !currentStatus);
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to update check-in state.');
    } finally {
      setActionLoading(null);
    }
  };

  // Compile individual participant manifest entries
  interface ManifestEntry {
    bookingId: string;
    participantName: string;
    isLead: boolean;
    date: string;
    checkedIn: boolean;
    waiver?: BookingWaiver;
  }

  const manifestEntries: ManifestEntry[] = [];
  batchBookings.forEach((b) => {
    const waiver = waivers.find((w) => w.bookingId === b.id);
    if (b.participantNames && b.participantNames.length > 0) {
      b.participantNames.forEach((name, idx) => {
        manifestEntries.push({
          bookingId: b.id,
          participantName: name,
          isLead: idx === 0,
          date: b.date,
          checkedIn: Boolean(b.checkedIn),
          waiver: idx === 0 ? waiver : undefined,
        });
      });
    } else {
      manifestEntries.push({
        bookingId: b.id,
        participantName: 'Registered Explorer',
        isLead: true,
        date: b.date,
        checkedIn: Boolean(b.checkedIn),
        waiver,
      });
    }
  });

  const filteredManifest = manifestEntries.filter((m) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      m.participantName.toLowerCase().includes(term) ||
      m.bookingId.toLowerCase().includes(term) ||
      (m.waiver && m.waiver.emergencyContactName.toLowerCase().includes(term))
    );
  });

  const totalPax = manifestEntries.length;
  const checkedInCount = manifestEntries.filter((m) => m.checkedIn).length;
  const signedWaiversCount = manifestEntries.filter((m) => m.waiver).length;
  const medicalAlertsCount = manifestEntries.filter(
    (m) => m.waiver && m.waiver.medicalConditions && m.waiver.medicalConditions.toLowerCase() !== 'none'
  ).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Guide Operations &amp; Park Safety
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Trail Coordinator Manifests
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Real-time hiker attendance check-in, emergency contacts, medical flags, and DENR permit manifests.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto print:hidden">
          <button
            onClick={loadData}
            className="p-2.5 rounded-full border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] transition-all shadow-sm"
            title="Refresh Roster"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <Printer className="w-4 h-4 text-[#d7dfc8]" />
            Print DENR Manifest
          </button>
        </div>
      </div>

      {/* ── BATCH SELECTOR STRIP ── */}
      <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#667068] shrink-0">
            Active Departure Batch:
          </span>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="px-4 py-2 rounded-2xl border border-[#183a2b]/20 bg-[#f4f0e6]/50 text-xs font-bold text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.adventureTitle} • {b.departureDate} (Guide: {b.coordinatorName})
              </option>
            ))}
          </select>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667068]" />
          <input
            type="text"
            placeholder="Search joiner, contact..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-[#183a2b]/15 bg-white text-xs text-[#183a2b] placeholder-[#667068] focus:outline-none"
          />
        </div>
      </div>

      {/* ── KPI METRICS CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Total Hikers</span>
            <Users className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {totalPax}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Confirmed slots on manifest</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Checked In</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-700">
            {checkedInCount} / {totalPax}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Present at jump-off point</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Signed Waivers</span>
            <CheckCircle2 className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {signedWaiversCount} / {totalPax}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Digital liability forms logged</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Medical Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-amber-700">
            {medicalAlertsCount}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Special attention required</p>
        </div>
      </div>

      {/* ── PRINT-ONLY OFFICIAL DENR HEADER ── */}
      <div className="hidden print:block text-center border-b-2 border-black pb-4 mb-6">
        <h2 className="text-xl font-bold uppercase tracking-wider">
          Republic of the Philippines • Department of Environment &amp; Natural Resources
        </h2>
        <h3 className="text-sm font-semibold">Protected Area Management Office (PAMO)</h3>
        <p className="text-xs mt-1">Official Mountaineering &amp; Eco-Tourism Passenger Manifest</p>
        <div className="flex justify-between text-xs mt-4 pt-2 border-t border-gray-400 font-mono">
          <span>Trail: {activeBatch?.adventureTitle}</span>
          <span>Departure: {activeBatch?.departureDate}</span>
          <span>Lead Guide: {activeBatch?.coordinatorName}</span>
          <span>Total Pax: {totalPax}</span>
        </div>
      </div>

      {/* ── MANIFEST ROSTER TABLE ── */}
      <div className="bg-white rounded-3xl border border-[#183a2b]/10 shadow-sm overflow-hidden print:border-none print:shadow-none">
        {loading ? (
          <div className="py-20 text-center text-xs font-semibold text-[#667068]">
            Loading expedition manifest...
          </div>
        ) : filteredManifest.length === 0 ? (
          <div className="py-16 text-center">
            <ClipboardList className="w-10 h-10 text-[#183a2b]/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-[#183a2b]">No Joiners on Manifest</h3>
            <p className="text-xs text-[#667068] mt-1">
              No confirmed bookings currently match this departure batch.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f0e6]/70 border-b border-[#183a2b]/10 text-[10px] font-bold uppercase tracking-wider text-[#667068]">
                  <th className="py-4 px-5">#</th>
                  <th className="py-4 px-5">Explorer / Participant</th>
                  <th className="py-4 px-5">Booking Ref</th>
                  <th className="py-4 px-5">Emergency Contact</th>
                  <th className="py-4 px-5">Medical Flags &amp; Allergies</th>
                  <th className="py-4 px-5">Safety Waiver</th>
                  <th className="py-4 px-5 text-right print:hidden">Jump-Off Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#183a2b]/5">
                {filteredManifest.map((entry, index) => {
                  const hasMedicalNotes =
                    entry.waiver?.medicalConditions &&
                    entry.waiver.medicalConditions.toLowerCase() !== 'none';

                  return (
                    <tr
                      key={`${entry.bookingId}-${index}`}
                      className={`hover:bg-[#f4f0e6]/30 transition-colors ${
                        entry.checkedIn ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      {/* Index */}
                      <td className="py-4 px-5 font-mono text-[#667068]">{index + 1}</td>

                      {/* Participant Name */}
                      <td className="py-4 px-5">
                        <div className="font-bold text-[#183a2b] flex items-center gap-1.5">
                          {entry.participantName}
                          {entry.isLead && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#183a2b]/10 text-[#183a2b]">
                              Lead
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Booking ID */}
                      <td className="py-4 px-5 font-mono text-[#667068]">
                        <Link
                          href={`/bookings/${entry.bookingId}`}
                          className="hover:underline text-[#183a2b] flex items-center gap-1"
                        >
                          {entry.bookingId.slice(0, 12)}
                          <ExternalLink className="w-3 h-3 text-[#667068] print:hidden" />
                        </Link>
                      </td>

                      {/* Emergency Contact */}
                      <td className="py-4 px-5">
                        {entry.waiver ? (
                          <div>
                            <span className="font-semibold text-[#183a2b] block">
                              {entry.waiver.emergencyContactName} ({entry.waiver.relationship})
                            </span>
                            <span className="font-mono text-[10px] text-[#667068] flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-[#183a2b]" />
                              {entry.waiver.emergencyContactPhone}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-[#667068] italic">Pending Waiver</span>
                        )}
                      </td>

                      {/* Medical Flags */}
                      <td className="py-4 px-5">
                        {hasMedicalNotes ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 font-medium text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                            {entry.waiver?.medicalConditions}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#667068]">Cleared / None</span>
                        )}
                      </td>

                      {/* Safety Waiver */}
                      <td className="py-4 px-5">
                        {entry.waiver ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Signed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            Unsigned
                          </span>
                        )}
                      </td>

                      {/* Jump-off Check-in Toggle */}
                      <td className="py-4 px-5 text-right print:hidden">
                        <button
                          type="button"
                          disabled={actionLoading === entry.bookingId}
                          onClick={() => handleToggleCheckIn(entry.bookingId, entry.checkedIn)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all shadow-sm ${
                            entry.checkedIn
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-white border border-[#183a2b]/20 hover:bg-[#183a2b]/5 text-[#183a2b]'
                          }`}
                        >
                          {entry.checkedIn ? '✓ Checked In' : 'Mark Present'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guide sign-off box (visible on print) */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-10 mt-10 border-t border-gray-400 text-xs">
        <div>
          <p className="font-bold">Lead Guide / Coordinator Signature:</p>
          <div className="h-14 border-b border-gray-600 mt-4" />
          <p className="mt-1 text-gray-600">{activeBatch?.coordinatorName}</p>
        </div>
        <div>
          <p className="font-bold">DENR Park Ranger / Station Officer:</p>
          <div className="h-14 border-b border-gray-600 mt-4" />
          <p className="mt-1 text-gray-600">Date &amp; Park Stamp</p>
        </div>
      </div>
    </main>
  );
}
