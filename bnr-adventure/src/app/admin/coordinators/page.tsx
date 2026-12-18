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
} from '@/frontend/data/client';
import { DepartureBatch, Booking, BookingWaiver, Adventure } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';

export default function CoordinatorManifestsPage() {
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [waivers, setWaivers] = useState<BookingWaiver[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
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
      setLoadError(friendlyError(e, 'We couldn’t load departure lists.'));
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
      setActionError(null);
      await loadData();
    } catch (e) {
      console.error(e);
      setActionError('Couldn’t update check-in. Try again.');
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
        participantName: 'Unnamed joiner',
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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      {actionError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{actionError}</p>
      )}
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 phone:contents">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Joiner list
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Who's going on each departure. Check people in at the meeting point and print the list for the ranger station.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto print:hidden phone:hidden">
          <button
            onClick={loadData}
            className="p-2.5 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-medium transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print for DENR
          </button>
        </div>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadData} retrying={loading} />}

      {/* ── BATCH SELECTOR STRIP ── */}
      <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 phone:gap-3 print:hidden">
        <div className="flex items-center gap-3 phone:flex-col phone:items-stretch phone:gap-1.5">
          <span className="text-xs font-medium text-muted shrink-0">
            Departure
          </span>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="px-4 py-2 rounded-2xl border border-forest/20 bg-sand/50 text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.adventureTitle} • {b.departureDate} (Guide: {b.coordinatorName})
              </option>
            ))}
          </select>
        </div>

        <div className="relative max-w-xs phone:max-w-none w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search joiner, contact…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-forest/15 bg-white text-xs text-forest placeholder-muted focus:outline-none"
          />
        </div>
      </div>

      {/* ── KPI METRICS CARDS ── */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Joiners</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {totalPax}
          </div>
          <p className="text-sm text-muted mt-0.5">Going on this departure</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Checked in</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {checkedInCount} / {totalPax}
          </div>
          <p className="text-sm text-muted mt-0.5">Arrived at the meeting point</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Signed waivers</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {signedWaiversCount} / {totalPax}
          </div>
          <p className="text-sm text-muted mt-0.5">Waiver signed online</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Medical alerts</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {medicalAlertsCount}
          </div>
          <p className="text-sm text-muted mt-0.5">Have medical notes to check</p>
        </div>
      </div>

      {/* ── PRINT-ONLY OFFICIAL DENR HEADER ── */}
      <div className="hidden print:block text-center border-b-2 border-black pb-4 mb-6">
        <h2 className="text-xl font-medium">
          Republic of the Philippines • Department of Environment &amp; Natural Resources
        </h2>
        <h3 className="text-sm font-medium">Protected Area Management Office (PAMO)</h3>
        <p className="text-xs mt-1">Official Mountaineering &amp; Eco-Tourism Passenger Manifest</p>
        <div className="flex justify-between text-xs mt-4 pt-2 border-t border-gray-400 font-mono">
          <span>Trail: {activeBatch?.adventureTitle}</span>
          <span>Departure: {activeBatch?.departureDate}</span>
          <span>Lead Guide: {activeBatch?.coordinatorName}</span>
          <span>Total Pax: {totalPax}</span>
        </div>
      </div>

      {/* ── MANIFEST ROSTER TABLE ── */}
      <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden print:border-none print:shadow-none">
        {loading ? (
          <div className="py-10 text-center text-xs font-medium text-muted">
            Loading expedition manifest...
          </div>
        ) : filteredManifest.length === 0 ? (
          <div className="py-10 text-center">
            <ClipboardList className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">No joiners yet</h3>
            <p className="text-sm text-muted mt-0.5">
              Nobody has booked this departure yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="stack-table w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-sand/70 border-b border-forest/10 text-xs font-medium text-muted">
                  <th className="py-2.5 px-5">#</th>
                  <th className="py-2.5 px-5">Joiner</th>
                  <th className="py-2.5 px-5">Booking ref</th>
                  <th className="py-2.5 px-5">Emergency contact</th>
                  <th className="py-2.5 px-5">Medical notes</th>
                  <th className="py-2.5 px-5">Waiver</th>
                  <th className="py-2.5 px-5 text-right print:hidden">Check-in</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/5">
                {filteredManifest.map((entry, index) => {
                  const hasMedicalNotes =
                    entry.waiver?.medicalConditions &&
                    entry.waiver.medicalConditions.toLowerCase() !== 'none';

                  return (
                    <tr
                      key={`${entry.bookingId}-${index}`}
                      className={`hover:bg-sand/30 transition-colors ${
                        entry.checkedIn ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      {/* Index */}
                      <td className="py-2.5 px-5 font-mono text-muted phone:!hidden">{index + 1}</td>

                      {/* Participant Name */}
                      <td className="py-2.5 px-5">
                        <div className="font-medium phone:text-base text-forest flex items-center gap-1.5">
                          {entry.participantName}
                          {entry.isLead && (
                            <span className="px-2 py-0.5 rounded-full text-2xs font-medium bg-forest/10 text-forest">
                              Lead
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Booking ID */}
                      <td data-label="Booking ref" className="py-2.5 px-5 font-mono text-muted">
                        <Link
                          href={`/bookings/${entry.bookingId}`}
                          className="tap hover:underline text-forest flex items-center gap-1"
                        >
                          {entry.bookingId.slice(0, 12)}
                          <ExternalLink className="w-3 h-3 text-muted print:hidden" />
                        </Link>
                      </td>

                      {/* Emergency Contact */}
                      <td data-label="Emergency" className="py-2.5 px-5">
                        {entry.waiver ? (
                          <div>
                            <span className="font-medium text-forest block">
                              {entry.waiver.emergencyContactName} ({entry.waiver.relationship})
                            </span>
                            <a
                              href={`tel:${entry.waiver.emergencyContactPhone.replace(/[^\d+]/g, '')}`}
                              className="tap font-mono text-xs phone:text-sm text-muted flex items-center gap-1 mt-0.5 phone:justify-end"
                            >
                              <Phone className="w-3 h-3 text-forest" />
                              {entry.waiver.emergencyContactPhone}
                            </a>
                          </div>
                        ) : (
                          <span className="text-xs text-muted">Not signed</span>
                        )}
                      </td>

                      {/* Medical Flags */}
                      <td data-label="Medical" className="py-2.5 px-5">
                        {hasMedicalNotes ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 font-medium text-xs">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                            {entry.waiver?.medicalConditions}
                          </span>
                        ) : (
                          <span className="text-xs text-muted">None</span>
                        )}
                      </td>

                      {/* Safety Waiver */}
                      <td data-label="Waiver" className="py-2.5 px-5">
                        {entry.waiver ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Signed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            Unsigned
                          </span>
                        )}
                      </td>

                      {/* Jump-off Check-in Toggle */}
                      <td className="py-2.5 px-5 text-right print:hidden phone:!mt-3">
                        <button
                          type="button"
                          disabled={actionLoading === entry.bookingId}
                          onClick={() => handleToggleCheckIn(entry.bookingId, entry.checkedIn)}
                          className={`px-3 py-1.5 phone:w-full phone:text-sm rounded-full text-xs font-medium transition-colors ${
                            entry.checkedIn
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-white border border-forest/20 hover:bg-forest/5 text-forest'
                          }`}
                        >
                          {entry.checkedIn ? 'Checked in' : 'Check in'}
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
          <p className="font-medium">Lead Guide / Coordinator Signature:</p>
          <div className="h-14 border-b border-gray-600 mt-4" />
          <p className="mt-1 text-gray-600">{activeBatch?.coordinatorName}</p>
        </div>
        <div>
          <p className="font-medium">DENR Park Ranger / Station Officer:</p>
          <div className="h-14 border-b border-gray-600 mt-4" />
          <p className="mt-1 text-gray-600">Date and park stamp</p>
        </div>
      </div>
    </main>
  );
}
