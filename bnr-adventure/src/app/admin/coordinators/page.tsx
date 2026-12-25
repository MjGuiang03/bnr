'use client';

import { TableSkeleton, ValueSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import {
  ClipboardList,
  Printer,
  CheckCircle2,
  Clock,
  Phone,
  AlertTriangle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { toggleBookingCheckIn } from '@/frontend/data/client';
import { setRpc, useRpc } from '@/frontend/data/hooks';
import type { ManifestBooking } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import Pagination from '@/frontend/components/ui/Pagination';
import SearchInput from '@/frontend/components/ui/SearchInput';
import { useClientList } from '@/frontend/hooks/useClientList';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';

/** One line of the list: a joiner of a booking. The lead (first name) carries the booking's waiver. */
interface ManifestEntry {
  key: string;
  bookingId: string;
  participantName: string;
  isLead: boolean;
  checkedIn: boolean;
  waiver: ManifestBooking['waiver'];
}

// Search by joiner name, booking ref and emergency contact (defined once, so the index is built per data change).
const entryText = (m: ManifestEntry) => `${m.participantName} ${m.bookingId} ${m.waiver?.emergencyContactName ?? ''}`;
const hasMedicalNotes = (m: ManifestEntry) => !!m.waiver?.medicalConditions && m.waiver.medicalConditions.toLowerCase() !== 'none';

/** One joiner row. Memoized, so a check-in or a keystroke re-renders only the rows that change. */
const ManifestRow = memo(function ManifestRow({
  entry,
  index,
  checkedIn,
  busy,
  onToggle,
}: {
  entry: ManifestEntry;
  index: number;
  checkedIn: boolean;
  busy: boolean;
  onToggle: (bookingId: string, next: boolean) => void;
}) {
  const medical = hasMedicalNotes(entry);
  return (
    <tr className={`hover:bg-sand/30 transition-colors ${checkedIn ? 'bg-emerald-50/30' : ''}`}>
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
        {medical ? (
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
          disabled={busy}
          aria-pressed={checkedIn}
          onClick={() => onToggle(entry.bookingId, !checkedIn)}
          className={`px-3 py-1.5 phone:w-full phone:text-sm rounded-full text-xs font-medium transition-colors ${
            checkedIn
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
              : 'bg-white border border-forest/20 hover:bg-forest/5 text-forest'
          }`}
        >
          {checkedIn ? 'Checked in' : 'Check in'}
        </button>
      </td>
    </tr>
  );
});

export default function CoordinatorManifestsPage() {
  // The departure picker uses the departures list shared with /admin/adventures; the joiners load per departure.
  const departures = useRpc('getAllDepartureBatches', []);
  const batches = departures.data;
  const [pickedBatchId, setPickedBatchId] = useState('');
  const activeBatch = batches?.find((b) => b.id === pickedBatchId) ?? batches?.[0];
  const batchId = activeBatch?.id ?? '';
  const manifest = useRpc(batchId ? 'getDepartureManifest' : null, [batchId]);
  const failed = departures.error ?? manifest.error;
  const loadError = failed ? friendlyError(failed, 'We couldn’t load departure lists.') : null;
  const loading = !failed && (!batches || (!!batchId && !manifest.data));

  const [actionError, setActionError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([departures.mutate(), manifest.mutate()]);
    } finally {
      setRefreshing(false);
    }
  };

  // Compile individual participant manifest entries
  const entries = useMemo(() => {
    const list: ManifestEntry[] = [];
    for (const b of manifest.data?.bookings ?? []) {
      const names = b.participantNames?.length ? b.participantNames : ['Unnamed joiner'];
      names.forEach((name, idx) => {
        list.push({
          key: `${b.id}-${idx}`,
          bookingId: b.id,
          participantName: name,
          isLead: idx === 0,
          checkedIn: Boolean(b.checkedIn),
          waiver: idx === 0 ? b.waiver : null,
        });
      });
    }
    return list;
  }, [manifest.data]);

  // Check-ins show at once (kept here until the server answers) and go back when it fails, for example offline.
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const toggleCheckIn = useCallback(
    async (bookingId: string, next: boolean) => {
      setActionError(null);
      setPending((p) => ({ ...p, [bookingId]: next }));
      try {
        await toggleBookingCheckIn(bookingId, next);
        // Saved: the cached list takes the new value before the pending mark goes away.
        await setRpc('getDepartureManifest', [batchId], (cur) =>
          cur && { ...cur, bookings: cur.bookings.map((b) => (b.id === bookingId ? { ...b, checkedIn: next } : b)) }
        );
      } catch (e) {
        console.error(e);
        setActionError(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'You’re offline, so that check-in wasn’t saved. Try again when you have signal.'
            : 'Couldn’t update check-in. Try again.'
        );
      } finally {
        setPending(({ [bookingId]: _done, ...rest }) => rest);
      }
    },
    [batchId]
  );
  const isCheckedIn = (m: ManifestEntry) => pending[m.bookingId] ?? m.checkedIn;

  const list = useClientList(entries, { query: searchTerm, text: entryText, pageSize: ROWS_PER_PAGE, resetKey: batchId });

  // The printed list (Print button or Ctrl+P) has every matching joiner, not only this page.
  const [printAll, setPrintAll] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrintAll(true));
    const after = () => setPrintAll(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  const shownRows = printAll ? list.matches : list.rows;
  const firstIndex = printAll ? 0 : (list.page - 1) * list.pageSize;

  const totalPax = entries.length;
  const checkedInCount = entries.filter(isCheckedIn).length;
  const signedWaiversCount = entries.filter((m) => m.waiver).length;
  const medicalAlertsCount = entries.filter(hasMedicalNotes).length;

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
            Who’s going on each departure. Check people in at the meeting point and print the list for the ranger station.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto print:hidden phone:hidden">
          <button
            onClick={() => void refresh()}
            className="p-2.5 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh list"
            aria-label="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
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

      {loadError && <LoadError message={loadError} onRetry={() => void refresh()} retrying={refreshing} />}

      {/* ── BATCH SELECTOR STRIP ── */}
      <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 phone:gap-3 print:hidden">
        <div className="flex items-center gap-3 phone:flex-col phone:items-stretch phone:gap-1.5">
          <span className="text-xs font-medium text-muted shrink-0">
            Departure
          </span>
          <select
            value={batchId}
            onChange={(e) => setPickedBatchId(e.target.value)}
            aria-label="Departure"
            className="px-4 py-2 rounded-2xl border border-forest/20 bg-sand/50 text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
          >
            {(batches ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.adventureTitle} • {b.departureDate} (Guide: {b.coordinatorName})
              </option>
            ))}
          </select>
        </div>

        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          label="Search joiners"
          placeholder="Search joiner, contact…"
          className="max-w-xs phone:max-w-none w-full"
          inputClassName="w-full pl-10 pr-10 py-2 rounded-2xl border border-forest/15 bg-white text-xs text-forest placeholder-muted focus:outline-none"
        />
      </div>

      {/* ── KPI METRICS CARDS ── */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Joiners</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {loading ? <ValueSkeleton className="h-7 w-10" /> : totalPax}
          </div>
          <p className="text-sm text-muted mt-0.5">Going on this departure</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Checked in</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {loading ? <ValueSkeleton className="h-7 w-16" /> : <>{checkedInCount} / {totalPax}</>}
          </div>
          <p className="text-sm text-muted mt-0.5">Arrived at the meeting point</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Signed waivers</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {loading ? <ValueSkeleton className="h-7 w-16" /> : <>{signedWaiversCount} / {totalPax}</>}
          </div>
          <p className="text-sm text-muted mt-0.5">Waiver signed online</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Medical alerts</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {loading ? <ValueSkeleton className="h-7 w-10" /> : medicalAlertsCount}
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
      <div
        ref={tableRef}
        tabIndex={-1}
        aria-busy={list.isStale}
        className="bg-white rounded-2xl border border-forest/10 overflow-hidden print:border-none print:shadow-none focus:outline-none"
      >
        {loading ? (
          <TableSkeleton label="Loading joiner list" columns={['w-4', 'w-32', 'w-20', 'w-28', 'w-28', 'w-16', 'w-20']} />
        ) : shownRows.length === 0 ? (
          <div className="py-10 text-center">
            <ClipboardList className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">{entries.length ? 'No matches' : 'No joiners yet'}</h3>
            <p className="text-sm text-muted mt-0.5">
              {entries.length ? 'No joiner on this departure matches your search.' : 'Nobody has booked this departure yet.'}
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
                {shownRows.map((entry, i) => (
                  <ManifestRow
                    key={entry.key}
                    entry={entry}
                    index={firstIndex + i}
                    checkedIn={isCheckedIn(entry)}
                    busy={entry.bookingId in pending}
                    onToggle={toggleCheckIn}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {!loading && (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          onPageChange={list.setPage}
          listRef={tableRef}
          noun="joiners"
          className="print:hidden"
        />
      )}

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
