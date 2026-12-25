'use client';

import { memo, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, Clock, Edit, MapPin, Users, CheckCircle2, ListChecks, ChevronRight, Truck, Phone, Trash2, Footprints } from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import { updateDepartureBatch, deleteDepartureBatch } from '@/frontend/data/client';
import { setRpc, useRpc } from '@/frontend/data/hooks';
import { departureRemoved, departureSaved } from '@/frontend/data/tripCache';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { canOptimize } from '@/frontend/lib/images';
import { DepartureBatch, TripBookingRow, durationText } from '@/shared/types';
import LoadError from '@/frontend/components/admin/LoadError';
import { TripEditorSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';
import { todayPH, tripDay } from '@/shared/lib/tripDate';

const BATCH_STATUS: Record<DepartureBatch['status'], { label: string; tone: string }> = {
  open: { label: 'Open', tone: 'bg-emerald-50 text-emerald-700' },
  almost_full: { label: 'Almost full', tone: 'bg-amber-50 text-amber-700' },
  sold_out: { label: 'Sold out', tone: 'bg-rose-50 text-rose-700' },
  completed: { label: 'Completed', tone: 'bg-forest/10 text-forest' },
  cancelled: { label: 'Cancelled', tone: 'bg-gray-100 text-gray-600' },
};

// Year shown only when it isn't this year, to keep rows short.
const fmtShort = (iso: string) => {
  const d = new Date(iso);
  const year = d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' as const } : {};
  return d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', ...year });
};

const NO_DEPARTURES: DepartureBatch[] = [];
const NO_BOOKINGS: TripBookingRow[] = [];

/** Rows of departure dates. A row opens that date's joiner list. */
const DepartureList = memo(function DepartureList({
  list,
  bookingsByBatch,
  onOpen,
}: {
  list: DepartureBatch[];
  bookingsByBatch: Map<string, TripBookingRow[]>;
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="divide-y divide-forest/10">
      {list.map((b) => {
        const meta = BATCH_STATUS[b.status] ?? BATCH_STATUS.open;
        const joiners = bookingsByBatch.get(b.id) ?? NO_BOOKINGS;
        const pct = b.maxCapacity ? Math.round((b.bookedSlots / b.maxCapacity) * 100) : 0;
        return (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => onOpen(b.id)}
              aria-label={`See joiners for ${fmtShort(b.departureDate)}`}
              className="flex w-full items-center gap-4 px-5 py-2.5 text-left transition-colors hover:bg-sand/50 phone:flex-wrap phone:gap-x-3 phone:gap-y-1 phone:px-4"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-forest">
                  {fmtShort(b.departureDate)}
                  {b.returnDate && b.returnDate.slice(0, 10) !== b.departureDate.slice(0, 10) && (
                    <span className="font-normal text-muted"> – {fmtShort(b.returnDate)}</span>
                  )}
                </p>
                <p className="truncate text-xs text-muted">
                  {b.coordinatorName || 'No coordinator'} · ₱{b.price.toLocaleString()}
                </p>
              </div>
              <div className="flex w-36 shrink-0 items-center gap-2 phone:w-auto phone:flex-1">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                  <div
                    className={`h-full rounded-full ${pct >= 100 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <span className="shrink-0 text-xs font-medium text-forest tabular-nums">{b.bookedSlots}/{b.maxCapacity}</span>
              </div>
              <span className={`w-24 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-medium ${meta.tone} phone:w-auto`}>{meta.label}</span>
              <span className="flex w-20 shrink-0 items-center justify-end gap-0.5 text-xs font-medium text-forest phone:w-auto">
                {joiners.length} {joiners.length === 1 ? 'booking' : 'bookings'} <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
});

// Read-only overview of one trip for admins: details, every departure date, and who booked each one.
// One request (getAdventureAdminView) instead of every booking and every user.
export default function AdminTripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const view = useRpc(id ? 'getAdventureAdminView' : null, [id ?? ''], {
    // The edit form reads the same trip, so it opens at once from here.
    onSuccess: (v) => {
      if (v.adventure) void setRpc('getAdventureById', [v.adventure.id], v.adventure);
    },
  });
  const adventure = view.data?.adventure ?? null;
  const batches = view.data?.departures ?? NO_DEPARTURES;
  const bookings = view.data?.bookings ?? NO_BOOKINGS;

  // The departure whose joiner list is open (by id, so a new status shows in the open dialog).
  const [openBatchId, setOpenBatchId] = useState<string | null>(null);
  const openBatch = batches.find((b) => b.id === openBatchId) ?? null;
  const [dateBusy, setDateBusy] = useState(false);
  const [dateError, setDateError] = useState('');
  const { confirm, confirmDialog } = useConfirm();

  // Managing one date (status, remove) happens in its joiner dialog. The change goes into this page
  // and into the admin trip list at once.
  const changeDateStatus = async (batch: DepartureBatch, status: DepartureBatch['status']) => {
    setDateBusy(true);
    setDateError('');
    try {
      const saved = await updateDepartureBatch(batch.id, { status });
      await departureSaved({ ...batch, ...(saved ?? {}), status });
    } catch (err) {
      setDateError(ruleOrFriendlyError(err, 'We couldn’t change this date. Try again.'));
    } finally {
      setDateBusy(false);
    }
  };
  const removeDate = async (batch: DepartureBatch) => {
    if (!(await confirm({ title: 'Remove this date?', message: 'Dates with bookings can’t be removed. Mark them cancelled instead.', confirmLabel: 'Remove', danger: true }))) return;
    setDateBusy(true);
    setDateError('');
    try {
      await deleteDepartureBatch(batch.id);
      setOpenBatchId(null);
      await departureRemoved(batch);
    } catch (err) {
      setDateError(ruleOrFriendlyError(err, 'We couldn’t remove this date. Try again.'));
    } finally {
      setDateBusy(false);
    }
  };

  const today = todayPH();
  const { upcoming, past } = useMemo(() => {
    const next = batches.filter((b) => tripDay(b.departureDate) >= today && b.status !== 'cancelled');
    const shown = new Set(next);
    // Past and cancelled dates, newest first.
    return { upcoming: next, past: batches.filter((b) => !shown.has(b)).reverse() };
  }, [batches, today]);
  const bookingsByBatch = useMemo(() => {
    const map = new Map<string, TripBookingRow[]>();
    for (const b of bookings) {
      if (!b.batchId) continue;
      const group = map.get(b.batchId);
      if (group) group.push(b);
      else map.set(b.batchId, [b]);
    }
    return map;
  }, [bookings]);

  if (!view.data) {
    if (view.error) {
      return (
        <div className="p-6">
          <LoadError message={friendlyError(view.error, 'We couldn’t load this trip.')} onRetry={() => void view.mutate()} retrying={view.isValidating} />
        </div>
      );
    }
    return <TripEditorSkeleton />;
  }

  if (!adventure) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4 text-center">
        <h2 className="font-display text-2xl font-medium text-forest">Trip not found</h2>
        <p className="text-xs text-muted mt-2 mb-6">This trip doesn’t exist or was deleted.</p>
        <Link href="/admin/adventures" className="inline-flex rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white">
          Back to adventures
        </Link>
      </div>
    );
  }

  const booked = upcoming.reduce((n, b) => n + b.bookedSlots, 0);
  const capacity = upcoming.reduce((n, b) => n + b.maxCapacity, 0);
  const photos = [adventure.imageUrl, ...(adventure.images ?? [])].filter(Boolean);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:pt-3 phone:space-y-4 font-manrope">
      <div className="flex items-center justify-between gap-3">
        <Link href="/admin/adventures" className="phone:hidden inline-flex items-center gap-2 text-xs font-medium text-forest hover:text-clay transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to adventures
        </Link>
        <Link
          href={`/admin/adventures/${adventure.id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-light transition-colors phone:ml-auto"
        >
          <Edit className="w-3.5 h-3.5" /> Edit trip
        </Link>
      </div>

      {/* Overview */}
      <section className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
        <div className="relative h-56 bg-forest/10 phone:h-44">
          {photos[0] && (
            <Image
              src={photos[0]}
              alt={adventure.title}
              fill
              sizes="(max-width: 1024px) 100vw, 1024px"
              loading="eager"
              fetchPriority="high"
              unoptimized={!canOptimize(photos[0])}
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white phone:left-4">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-forest/85 px-2.5 py-1 text-xs font-medium text-moss">{adventure.category}</span>
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-forest">{adventure.difficulty}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${adventure.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'}`}>
                {adventure.active ? 'Open for booking' : 'Closed'}
              </span>
              {adventure.featured && <span className="rounded-full bg-clay px-2.5 py-1 text-xs font-medium text-white">Featured</span>}
            </div>
            <h1 className="mt-2 font-display text-3xl font-medium leading-tight phone:text-2xl">{adventure.title}</h1>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-forest/10 sm:grid-cols-4">
          {[
            { icon: MapPin, label: 'Location', value: adventure.location },
            { icon: Clock, label: 'Duration', value: durationText(adventure) },
            { icon: Users, label: 'Max per departure', value: `${adventure.maxParticipants} pax` },
            { icon: CalendarDays, label: 'Price', value: `₱${adventure.price.toLocaleString()} per joiner` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white px-5 py-4 phone:px-4">
              <p className="flex items-center gap-1.5 text-xs text-muted"><Icon className="h-3.5 w-3.5" /> {label}</p>
              <p className="mt-1 text-sm font-semibold text-forest">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-px border-t border-forest/10 bg-forest/10">
          {[
            { label: 'Upcoming dates', value: upcoming.length },
            { label: 'Seats booked (upcoming)', value: `${booked} / ${capacity}` },
            { label: 'Active bookings', value: bookings.length },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white px-5 py-4 phone:px-3">
              <p className="font-display text-2xl font-medium text-forest tabular-nums phone:text-xl">{value}</p>
              <p className="text-xs text-muted">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Departure dates */}
      <section className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-forest/10 px-5 py-4 phone:px-4">
          <h2 className="font-display text-lg font-semibold text-forest">Upcoming departures</h2>
          <Link href={`/admin/adventures?addDates=${adventure.id}`} className="text-xs font-semibold text-forest underline underline-offset-2 hover:text-clay">
            Add dates
          </Link>
        </div>
        {upcoming.length ? (
          <DepartureList list={upcoming} bookingsByBatch={bookingsByBatch} onOpen={setOpenBatchId} />
        ) : (
          <p className="px-5 py-8 text-center text-xs text-muted">No upcoming dates yet.</p>
        )}
      </section>

      {past.length > 0 && (
        <details className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
          <summary className="cursor-pointer px-5 py-4 font-display text-lg font-semibold text-forest phone:px-4">
            Past and cancelled departures ({past.length})
          </summary>
          <div className="border-t border-forest/10">
            <DepartureList list={past} bookingsByBatch={bookingsByBatch} onOpen={setOpenBatchId} />
          </div>
        </details>
      )}

      {/* Drivers, pickup points and jump-off */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-forest/10 bg-white p-5 phone:p-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-forest"><Truck className="h-4 w-4" /> Drivers</h2>
          {adventure.drivers?.length ? (
            <ul className="mt-3 divide-y divide-forest/10">
              {adventure.drivers.map((d, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-forest">{d.name}</p>
                    {d.vehicle && <p className="text-xs text-muted">{d.vehicle}</p>}
                  </div>
                  <a href={`tel:${d.phone}`} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-forest hover:text-clay">
                    <Phone className="h-3.5 w-3.5" /> {d.phone}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">No drivers assigned. Add them in Edit trip.</p>
          )}
        </div>
        <div className="rounded-2xl border border-forest/10 bg-white p-5 phone:p-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-forest"><MapPin className="h-4 w-4" /> Pickup points</h2>
          {adventure.pickupPoints?.length ? (
            <ul className="mt-3 divide-y divide-forest/10">
              {adventure.pickupPoints.map((pt, i) => (
                <li key={i} className="py-2 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-forest">{pt.place}</p>
                    {pt.time && <span className="shrink-0 text-xs font-medium text-clay">{pt.time}</span>}
                  </div>
                  {pt.notes && <p className="text-xs text-muted">{pt.notes}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">No pickup points yet. Add them in Edit trip.</p>
          )}
        </div>
        <div className="rounded-2xl border border-forest/10 bg-white p-5 phone:p-4 sm:col-span-2 lg:col-span-1">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-forest"><Footprints className="h-4 w-4" /> Jump-off</h2>
          {adventure.jumpOff?.place ? (
            <div className="mt-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-forest">{adventure.jumpOff.place}</p>
                {adventure.jumpOff.time && <span className="shrink-0 text-xs font-medium text-clay">{adventure.jumpOff.time}</span>}
              </div>
              {adventure.jumpOff.notes && <p className="mt-0.5 whitespace-pre-line text-xs text-muted">{adventure.jumpOff.notes}</p>}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">No jump-off yet. Add it in Edit trip.</p>
          )}
        </div>
      </section>

      {/* About */}
      <section className="rounded-2xl border border-forest/10 bg-white p-5 space-y-5 phone:p-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-forest">About this trip</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">{adventure.description}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            { icon: CheckCircle2, title: 'Inclusions', items: adventure.includes },
            { icon: ListChecks, title: 'Packing checklist', items: adventure.requirements },
          ].map(({ icon: Icon, title, items }) => (
            <div key={title}>
              <h3 className="text-sm font-semibold text-forest">{title}</h3>
              {items?.length ? (
                <ul className="mt-2 space-y-1.5">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-ink">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-forest/60" /> {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted">None listed.</p>
              )}
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <div>
            <h3 className="text-sm font-semibold text-forest">Photos</h3>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {photos.map((src) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-lg bg-forest/5">
                  <Image src={src} alt="" fill sizes="(max-width: 640px) 33vw, 200px" unoptimized={!canOptimize(src)} className="object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      <JoinersDialog
        batch={openBatch}
        bookings={openBatch ? bookingsByBatch.get(openBatch.id) ?? NO_BOOKINGS : NO_BOOKINGS}
        busy={dateBusy}
        error={dateError}
        onStatus={changeDateStatus}
        onRemove={removeDate}
        onClose={() => { setOpenBatchId(null); setDateError(''); }}
      />
      {confirmDialog}
    </main>
  );
}

const PAYMENT_LABEL: Record<string, { label: string; tone: string }> = {
  unpaid: { label: 'Unpaid', tone: 'bg-gray-100 text-gray-700' },
  payment_submitted: { label: 'To review', tone: 'bg-amber-50 text-amber-700' },
  verified: { label: 'Paid', tone: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: 'Rejected', tone: 'bg-rose-50 text-rose-700' },
};

// Everyone booked on one departure: who booked, their companions, contact, payment and waiver.
function JoinersDialog({ batch, bookings, busy, error, onStatus, onRemove, onClose }: {
  batch: DepartureBatch | null;
  bookings: TripBookingRow[];
  busy: boolean;
  error: string;
  onStatus: (b: DepartureBatch, status: DepartureBatch['status']) => void;
  onRemove: (b: DepartureBatch) => void;
  onClose: () => void;
}) {
  const pax = bookings.reduce((n, b) => n + b.participantCount, 0);
  return (
    <Dialog
      open={!!batch}
      onClose={onClose}
      size="lg"
      title={batch ? `Joiners · ${fmtShort(batch.departureDate)}` : 'Joiners'}
      footer={
        batch && (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-forest">
              Date status
              <select
                value={batch.status}
                disabled={busy}
                onChange={(e) => onStatus(batch, e.target.value as DepartureBatch['status'])}
                className="rounded-lg border border-forest/20 bg-white px-2 py-1.5 text-xs text-forest"
              >
                {(Object.keys(BATCH_STATUS) as DepartureBatch['status'][]).map((st) => (
                  <option key={st} value={st}>{BATCH_STATUS[st].label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => onRemove(batch)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove date
            </button>
          </div>
        )
      }
      description={batch ? `${pax} joiner${pax === 1 ? '' : 's'} in ${bookings.length} booking${bookings.length === 1 ? '' : 's'} · ${batch.bookedSlots}/${batch.maxCapacity} seats taken` : undefined}
    >
      {error && <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
      {bookings.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No one has booked this date yet.</p>
      ) : (
        <ul className="divide-y divide-forest/10">
          {bookings.map((b) => {
            const u = b.joiner;
            const pay = PAYMENT_LABEL[b.paymentStatus || 'unpaid'] ?? PAYMENT_LABEL.unpaid;
            const names = b.participantNames.filter(Boolean);
            return (
              <li key={b.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-forest">{u?.name || 'Traveler'}</p>
                    <p className="text-xs text-muted">
                      {[u?.phone, u?.email].filter(Boolean).join(' · ') || 'No contact on file'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5 text-xs font-medium">
                    <span className={`rounded-full px-2 py-0.5 ${pay.tone}`}>{pay.label}</span>
                    <span className="rounded-full bg-sand px-2 py-0.5 capitalize text-forest">{b.status}</span>
                    {b.waiverSigned && <span className="rounded-full bg-forest/10 px-2 py-0.5 text-forest">Waiver signed</span>}
                    {b.checkedIn && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">Checked in</span>}
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-forest">
                  <span className="text-muted">{b.participantCount} pax: </span>
                  {names.length ? names.join(', ') : 'Names not given yet'}
                </p>
                {u?.emergencyContact && <p className="text-xs text-muted">Emergency contact: {u.emergencyContact}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
