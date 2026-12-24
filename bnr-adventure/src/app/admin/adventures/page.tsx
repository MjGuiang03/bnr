'use client';

import { AdminTripCardsSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { memo, useCallback, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  MapPin,
  Clock,
  Users,
  Edit,
  Trash2,
  X,
  CalendarDays,
  RefreshCw,
} from 'lucide-react';
import {
  createAdventure,
  deleteAdventure,
  updateAdventure,
  createDepartureBatch,
} from '@/frontend/data/client';
import { useRpc } from '@/frontend/data/hooks';
import { departuresAdded, tripDeleted, tripSaved } from '@/frontend/data/tripCache';
import { Adventure, DepartureBatch, StaffOption, durationText } from '@/shared/types';
import Dialog from '@/frontend/components/ui/Dialog';
import Pagination from '@/frontend/components/ui/Pagination';
import SearchInput from '@/frontend/components/ui/SearchInput';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { canOptimize } from '@/frontend/lib/images';
import LoadError from '@/frontend/components/admin/LoadError';
import { cleanDrivers, cleanJumpOff, cleanPickups, tripDuration, type TripDraft } from '@/frontend/components/admin/tripDraft';
import { useClientList } from '@/frontend/hooks/useClientList';
import { useUrlSearch } from '@/frontend/hooks/useUrlSearch';
import { CARDS_PER_PAGE } from '@/shared/config/pagination';
import { tripDay } from '@/shared/lib/tripDate';

import { batchFormSchema, dateRowSchema, check, todayPH } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';

// The trip form and the photo fields load only when "Add adventure" is opened. Pointing at or
// focusing the button starts the download, so the form is usually there by the click.
const loadTripForm = () => import('@/frontend/components/admin/TripForm');
const loadMediaFields = () => import('@/frontend/components/admin/AdventureMediaFields');
const TripForm = dynamic(loadTripForm, { loading: () => <FormLoading /> });
const AdventureMediaFields = dynamic(loadMediaFields);
const preloadCreateForm = () => {
  void loadTripForm();
  void loadMediaFields();
};

function FormLoading() {
  return (
    <div role="status" className="grid h-64 place-items-center text-xs text-muted">
      Loading the form…
    </div>
  );
}

/** A departure still to come: not cancelled or finished, on or after today (Philippine date). */
const isUpcoming = (b: DepartureBatch, today: string) =>
  tripDay(b.departureDate) >= today && b.status !== 'cancelled' && b.status !== 'completed';

type TripItem = { adv: Adventure; guide: string };
// Search by trip name, place and the coordinator's name (defined once, so the index is built per data change).
const tripText = (x: TripItem) => `${x.adv.title} ${x.adv.location} ${x.guide}`;
const NO_DEPARTURES: DepartureBatch[] = [];

/** One trip with all of its dates. Memoized, so typing in the search box does not re-render every card. */
const TripCard = memo(function TripCard({
  adv,
  departures,
  today,
  busy,
  onToggle,
  onDelete,
  onAddDates,
}: {
  adv: Adventure;
  /** This trip's departures, earliest first. */
  departures: DepartureBatch[];
  today: string;
  busy: boolean;
  onToggle: (adv: Adventure, active: boolean) => void;
  onDelete: (adv: Adventure) => void;
  onAddDates: (id: string) => void;
}) {
  const router = useRouter();
  const upcoming = departures.filter((b) => isUpcoming(b, today));
  const upcomingCount = upcoming.length;
  const nextBatch = upcoming.find((b) => b.status !== 'sold_out') || upcoming[0] || departures[0];
  const booked = nextBatch ? nextBatch.bookedSlots : 0;
  const capacity = nextBatch ? nextBatch.maxCapacity : adv.maxParticipants;
  const occupancyPct = capacity > 0 ? Math.round((booked / capacity) * 100) : 0;

  return (
    <div
      onClick={(e) => {
        // The whole card opens the trip; its own buttons, links and status menu keep working.
        if ((e.target as HTMLElement).closest('a, button, select, input, label')) return;
        router.push(`/admin/adventures/${adv.id}`);
      }}
      className="bg-white rounded-2xl border border-forest/10 overflow-hidden transition-colors flex flex-col justify-between cursor-pointer hover:border-forest/30"
    >
      <div>
        {/* Cover Image & Badges */}
        <div className="relative h-32 bg-forest/10 overflow-hidden">
          {adv.imageUrl && (
            <Image
              src={adv.imageUrl}
              alt={adv.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
              // Links from other sites skip the optimizer (see next.config.js remotePatterns).
              unoptimized={!canOptimize(adv.imageUrl)}
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-forest/85 text-moss text-xs font-medium">
              {adv.category}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                adv.difficulty === 'Easy'
                  ? 'bg-emerald-100/95 text-emerald-800'
                  : adv.difficulty === 'Hard'
                  ? 'bg-rose-100/95 text-rose-800'
                  : 'bg-amber-100/95 text-amber-800'
              }`}
            >
              {adv.difficulty}
            </span>
          </div>

          <div className="absolute top-3 right-3">
            <select
              value={adv.active ? 'open' : 'closed'}
              disabled={busy}
              aria-label={`Booking status of ${adv.title}`}
              onChange={(e) => onToggle(adv, e.target.value === 'open')}
              className={`px-3 py-1 rounded-full text-xs font-medium border focus:outline-none cursor-pointer ${
                adv.active
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-gray-100 text-gray-700 border-gray-300'
              }`}
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        {/* Card Content */}
        <div className="px-4 py-3 space-y-3">
          <div>
            <h3 className="font-display text-lg font-medium text-forest leading-snug">
              <Link href={`/admin/adventures/${adv.id}`} className="hover:text-clay transition-colors">
                {adv.title}
              </Link>
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-clay shrink-0" />
                {adv.location}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {durationText(adv)}
              </span>
            </div>
          </div>

          {/* Slot Availability */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-forest" /> Next date seats:
              </span>
              <span className="font-medium text-forest">
                {booked} / {capacity} Pax ({capacity - booked > 0 ? `${capacity - booked} left` : 'Full'})
              </span>
            </div>
            <div className="w-full bg-sand h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-colors duration-500 ${
                  occupancyPct >= 100
                    ? 'bg-rose-600'
                    : occupancyPct >= 75
                    ? 'bg-amber-500'
                    : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(occupancyPct, 100)}%` }}
              />
            </div>
            {/* Every upcoming date of this trip on the one card */}
            <div className="pt-1">
              <p className="flex items-center gap-1 text-xs font-medium text-forest">
                <CalendarDays className="w-3.5 h-3.5 text-clay" />
                {upcomingCount === 0 ? 'No upcoming dates' : upcomingCount === 1 ? '1 date' : `${upcomingCount} dates`}
              </p>
              {upcomingCount > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {upcoming.slice(0, 6).map((b) => (
                    <span
                      key={b.id}
                      title={`${b.bookedSlots}/${b.maxCapacity} seats`}
                      className={`rounded-md px-1.5 py-0.5 text-2xs font-medium tabular-nums ${
                        b.status === 'sold_out' ? 'bg-rose-50 text-rose-700 line-through' : 'bg-sand text-forest'
                      }`}
                    >
                      {new Date(b.departureDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                    </span>
                  ))}
                  {upcomingCount > 6 && (
                    <span className="rounded-md px-1.5 py-0.5 text-2xs font-medium text-muted">+{upcomingCount - 6} more</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: price, then actions (add dates is the main one; edit/delete are icons) */}
      <div className="flex items-center justify-between gap-3 border-t border-forest/10 px-4 py-3">
        <p className="min-w-0 leading-tight">
          <span className="block font-display text-lg font-medium text-forest tabular-nums">
            ₱{adv.price.toLocaleString()}
          </span>
          <span className="text-xs text-muted">per joiner</span>
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddDates(adv.id)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-forest/[0.07] px-3 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-white"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Add dates
          </button>
          <Link
            href={`/admin/adventures/${adv.id}/edit`}
            aria-label={`Edit ${adv.title}`}
            title="Edit trip"
            className="grid h-9 w-9 place-items-center rounded-lg border border-forest/15 text-forest transition-colors hover:border-forest/40 hover:bg-forest/5"
          >
            <Edit className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(adv)}
            aria-label={`Delete ${adv.title}`}
            title="Delete trip"
            className="grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
});

export default function AdminAdventuresPage() {
  // Staff see every trip, closed ones too. The departures and leaders are shared with the other admin pages.
  const trips = useRpc('getAllAdventures', [false]);
  const departures = useRpc('getAllDepartureBatches', []);
  const leaders = useRpc('getStaffOptions', []);
  const { data: adventures, mutate: mutateTrips } = trips;
  const { data: batches, mutate: mutateBatches } = departures;
  const { data: staff, mutate: mutateStaff } = leaders;
  const ready = !!adventures && !!batches;
  const failed = trips.error ?? departures.error;
  const loadError = failed ? friendlyError(failed, 'We couldn’t load adventures.') : null;

  const [listError, setListError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const { confirm, confirmDialog } = useConfirm();
  const listRef = useRef<HTMLDivElement>(null);
  const today = todayPH();

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([mutateTrips(), mutateBatches(), mutateStaff()]);
    } finally {
      setRefreshing(false);
    }
  };

  // --- Search, filter and pages (in the browser: every trip is already here) ---
  const items = useMemo(() => {
    const names = new Map((staff ?? []).map((s) => [s.id, s.name]));
    return (adventures ?? []).map((adv) => ({ adv, guide: names.get(adv.coordinatorId) ?? '' }));
  }, [adventures, staff]);
  const inCategory = useCallback((x: TripItem) => categoryFilter === 'All' || x.adv.category === categoryFilter, [categoryFilter]);
  const list = useClientList(items, { query: searchTerm, text: tripText, filter: inCategory, pageSize: CARDS_PER_PAGE, resetKey: categoryFilter });

  const categories = useMemo(
    () => ['All', ...Array.from(new Set((adventures ?? []).map((a) => a.category).filter(Boolean)))],
    [adventures]
  );

  // Each trip's departures, earliest first, grouped once per data change.
  const byTrip = useMemo(() => {
    const map = new Map<string, DepartureBatch[]>();
    for (const b of batches ?? []) {
      const group = map.get(b.adventureId);
      if (group) group.push(b);
      else map.set(b.adventureId, [b]);
    }
    for (const group of map.values()) group.sort((x, y) => x.departureDate.localeCompare(y.departureDate));
    return map;
  }, [batches]);

  const stats = useMemo(() => {
    const upcoming = (batches ?? []).filter((b) => isUpcoming(b, today));
    return {
      upcomingDates: upcoming.length,
      soldOut: upcoming.filter((b) => b.status === 'sold_out').length,
      seatsBooked: upcoming.reduce((sum, b) => sum + (b.bookedSlots || 0), 0),
      active: (adventures ?? []).filter((a) => a.active).length,
      total: adventures?.length ?? 0,
    };
  }, [batches, adventures, today]);

  // --- Card actions: each changes only the trip it is about ---

  // Open/closed shows at once and goes back if the server refuses it.
  const toggleActive = useCallback(
    async (adv: Adventure, nextActive: boolean) => {
      setBusyId(adv.id);
      setListError(null);
      try {
        const result: { saved?: Adventure | null } = {};
        await mutateTrips(
          async (current) => {
            const saved = await updateAdventure(adv.id, { active: nextActive });
            result.saved = saved;
            // null: the trip is gone (deleted elsewhere).
            return saved ? current?.map((a) => (a.id === adv.id ? saved : a)) : current?.filter((a) => a.id !== adv.id);
          },
          {
            optimisticData: (current) => (current ?? []).map((a) => (a.id === adv.id ? { ...a, active: nextActive } : a)),
            rollbackOnError: true,
            revalidate: false,
          }
        );
        // The trip page and the edit form show the change too.
        if (result.saved) void tripSaved(result.saved);
      } catch (e) {
        console.error(e);
        // For example: a trip can't open for booking without its packing & assembly details.
        setListError(`“${adv.title}”: ${ruleOrFriendlyError(e, 'We couldn’t change this trip. Try again.')}`);
      } finally {
        setBusyId(null);
      }
    },
    [mutateTrips]
  );

  const removeTrip = useCallback(
    async (adv: Adventure) => {
      if (!(await confirm({ title: `Delete "${adv.title}"?`, message: 'Joiners will no longer see this trip. Its bookings, payments and reviews are kept.', confirmLabel: 'Delete', danger: true }))) return;
      setListError(null);
      try {
        await mutateTrips(
          async (current) => {
            await deleteAdventure(adv.id);
            return current?.filter((a) => a.id !== adv.id);
          },
          { optimisticData: (current) => (current ?? []).filter((a) => a.id !== adv.id), rollbackOnError: true, revalidate: false }
        );
        void tripDeleted(adv.id);
      } catch (e) {
        console.error(e);
        setListError(ruleOrFriendlyError(e, `We couldn’t delete "${adv.title}". Try again.`));
      }
    },
    [confirm, mutateTrips]
  );

  // --- Add a trip ---
  const [createOpen, setCreateOpen] = useState(false);
  // Counts the openings, so the form starts empty each time.
  const [createOpens, setCreateOpens] = useState(0);
  const openCreate = () => {
    setCreateOpens((n) => n + 1);
    setCreateOpen(true);
  };
  const tripCreated = (created: Adventure, added: DepartureBatch[], warning: string | null) => {
    void mutateTrips((current) => current && [...current, created], { revalidate: false });
    void departuresAdded(added);
    setCreateOpen(false);
    setListError(warning);
  };

  // --- Schedule departures: a card's "Add dates", or ?addDates=<id> from the trip page (once) ---
  const urlSearch = useUrlSearch();
  const linkedTrip = urlSearch === null ? null : new URLSearchParams(urlSearch).get('addDates');
  const [batchPick, setBatchPick] = useState<string | null | undefined>(undefined);
  const [batchOpens, setBatchOpens] = useState(0);
  const batchTripId =
    batchPick === undefined ? (linkedTrip && adventures?.some((a) => a.id === linkedTrip) ? linkedTrip : null) : batchPick;
  const openBatch = useCallback((id: string) => {
    setBatchPick(id);
    setBatchOpens((n) => n + 1);
  }, []);
  const closeBatch = () => {
    setBatchPick(null);
    if (linkedTrip) window.history.replaceState(null, '', window.location.pathname);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">
            Adventures
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Every trip you posted, with all of its dates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto phone:self-stretch">
          <button
            onClick={() => void refresh()}
            className="p-2.5 rounded-xl border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh data"
            aria-label="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing || (!ready && !failed) ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={openCreate}
            onPointerEnter={preloadCreateForm}
            onFocus={preloadCreateForm}
            className="inline-flex items-center fab gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-white hover:bg-forest-light transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add adventure</span>
          </button>
        </div>
      </div>

      {loadError && <LoadError message={loadError} onRetry={() => void refresh()} retrying={refreshing} />}
      {listError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{listError}</p>
      )}

      {/* ── KPI METRICS ── */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Active adventures</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {stats.active} <span className="text-sm font-normal text-muted">/ {stats.total}</span>
          </div>
          <p className="text-sm text-muted mt-0.5">Open for booking</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Upcoming dates</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {stats.upcomingDates}
          </div>
          <p className="text-sm text-muted mt-0.5">Across all adventures</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Seats booked</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {stats.seatsBooked}
          </div>
          <p className="text-sm text-muted mt-0.5">On upcoming dates</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Sold-out dates</p>
          <div className="font-display text-2xl font-medium tabular-nums text-clay">
            {stats.soldOut}
          </div>
          <p className="text-sm text-muted mt-0.5">No seats left</p>
        </div>
      </div>

      {/* ── SEARCH & FILTER BAR ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-forest/10 phone:gap-3 phone:rounded-none phone:border-0 phone:bg-transparent phone:p-0">
        {/* Search + Contextual Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:justify-end">
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            label="Search adventures"
            placeholder="Search route, location, guide…"
            className="w-full sm:w-64"
            inputClassName="w-full pl-10 pr-10 py-2 rounded-xl bg-sand/50 border border-forest/15 text-xs text-forest outline-none focus:border-forest"
          />

            <div className="chip-row flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  aria-pressed={categoryFilter === cat}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    categoryFilter === cat
                      ? 'bg-forest text-white'
                      : 'bg-white text-muted border border-forest/15 hover:bg-gray-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
        </div>
      </div>

      {/* ── ADVENTURE CARDS: one per trip, with all of its dates, 12 a page ── */}
      {!ready ? (
        !failed && <AdminTripCardsSkeleton />
      ) : list.total > 0 ? (
        <div
          ref={listRef}
          tabIndex={-1}
          aria-busy={list.isStale}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 phone:grid-cols-1 phone:gap-3 focus:outline-none"
        >
          {list.rows.map(({ adv }) => (
            <TripCard
              key={adv.id}
              adv={adv}
              departures={byTrip.get(adv.id) ?? NO_DEPARTURES}
              today={today}
              busy={busyId === adv.id}
              onToggle={toggleActive}
              onDelete={removeTrip}
              onAddDates={openBatch}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-forest/10 py-10 text-center text-xs text-muted">
          No adventures found matching your criteria.
        </div>
      )}
      {ready && (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          onPageChange={list.setPage}
          listRef={listRef}
          noun="adventures"
        />
      )}

      {/* ── CREATE ADVENTURE MODAL ── */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add a trip"
        description="Publish a hike, cave trip or community trip."
        size="lg"
        dismissible={false}
      >
        {createOpen && (
          <CreateTripForm
            key={createOpens}
            adventures={adventures ?? []}
            staff={staff}
            onCancel={() => setCreateOpen(false)}
            onCreated={tripCreated}
          />
        )}
      </Dialog>

      {/* ── SCHEDULE NEW BATCH MODAL ── */}
      <Dialog open={!!batchTripId} onClose={closeBatch} title="Schedule a departure" dismissible={false}>
        {batchTripId && adventures && (
          <BatchForm
            key={`${batchTripId}-${batchOpens}`}
            tripId={batchTripId}
            adventures={adventures}
            staff={staff ?? []}
            onSaved={departuresAdded}
            onDone={closeBatch}
          />
        )}
      </Dialog>
      {confirmDialog}
    </main>
  );
}

/**
 * The new-trip form. It keeps its own state (photos, video, dates, errors), so typing re-renders only
 * this dialog. The trip is saved first, then its dates one by one: a date that fails is reported,
 * and the trip is never saved twice.
 */
function CreateTripForm({
  adventures,
  staff,
  onCancel,
  onCreated,
}: {
  adventures: Adventure[];
  staff: StaffOption[] | undefined;
  onCancel: () => void;
  onCreated: (trip: Adventure, departures: DepartureBatch[], warning: string | null) => void;
}) {
  // Media for a new adventure: photos[0] is the cover.
  const [photos, setPhotos] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  // Optional departure dates entered while creating a new adventure.
  const [dates, setDates] = useState<DateRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const knownLocations = useMemo(() => Array.from(new Set(adventures.map((a) => a.location).filter(Boolean))), [adventures]);
  const knownCategories = useMemo(() => adventures.map((a) => a.category), [adventures]);

  const submit = async (draft: TripDraft) => {
    setError(null);

    // Checks the browser can't do on its own; messages say what to fix.
    if (!draft.title) return setError('Give the trip a name.');
    if (!draft.price || draft.price < 1) return setError('Enter a price per joiner.');
    if (!draft.location) return setError('Add where the trip goes.');
    const datesToAdd = dates.filter((r) => r.dep || r.ret);
    const rowError = validateRows(datesToAdd);
    if (rowError) return setError(rowError);

    setSubmitting(true);
    let created: Adventure;
    try {
      const { label: durationLabel, minutes } = tripDuration(draft);
      // Without a chosen coordinator the server makes the signed-in admin the leader.
      created = await createAdventure({
        title: draft.title,
        description: draft.description,
        imageUrl:
          photos[0] ||
          'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800',
        images: photos.slice(1),
        videoUrl: videoUrl || undefined,
        category: draft.category,
        price: Number(draft.price),
        duration: minutes,
        durationLabel,
        maxParticipants: draft.maxParticipants,
        difficulty: draft.difficulty,
        location: draft.location,
        includes: draft.includes,
        requirements: draft.requirements,
        drivers: cleanDrivers(draft.drivers),
        pickupPoints: cleanPickups(draft.pickupPoints),
        jumpOff: cleanJumpOff(draft.jumpOff),
        featured: draft.featured,
        active: draft.active,
        coordinatorId: draft.coordinatorId,
      });
    } catch (err) {
      console.error(err);
      setError(friendlyError(err, 'We couldn’t save this trip. Try again.'));
      setSubmitting(false);
      return;
    }

    const added: DepartureBatch[] = [];
    const leaderName = staff?.find((c) => c.id === created.coordinatorId)?.name || 'Trail Coordinator';
    try {
      for (const r of datesToAdd) {
        added.push(
          await createDepartureBatch({
            adventureId: created.id,
            adventureTitle: created.title,
            departureDate: r.dep,
            returnDate: r.ret,
            coordinatorId: created.coordinatorId,
            coordinatorName: leaderName,
            maxCapacity: created.maxParticipants,
            price: created.price,
            status: 'open',
          })
        );
      }
    } catch (err) {
      console.error(err);
    }
    setSubmitting(false);
    const missed = datesToAdd.length - added.length;
    onCreated(
      created,
      added,
      missed
        ? `“${created.title}” was saved, but ${missed === 1 ? '1 date' : `${missed} dates`} didn’t save. Add ${missed === 1 ? 'it' : 'them'} with “Add dates” on its card.`
        : null
    );
  };

  // The leader picker starts on the first coordinator, so the form waits for the list.
  if (!staff) return <FormLoading />;
  return (
    <TripForm
      coordinators={staff}
      knownLocations={knownLocations}
      knownCategories={knownCategories}
      submitting={submitting}
      error={error}
      onSubmit={submit}
      onCancel={onCancel}
      mediaSlot={
        <AdventureMediaFields
          photos={photos}
          onPhotosChange={setPhotos}
          videoUrl={videoUrl}
          onVideoChange={setVideoUrl}
        />
      }
      datesSlot={<DateRowsEditor rows={dates} onChange={setDates} allowEmpty />}
    />
  );
}

/**
 * Departure dates for one trip. Keeps its own state, so typing re-renders only this dialog.
 * Each saved date goes into the shared lists at once; when some fail, only those stay in the form.
 */
function BatchForm({
  tripId,
  adventures,
  staff,
  onSaved,
  onDone,
}: {
  tripId: string;
  adventures: Adventure[];
  staff: StaffOption[];
  onSaved: (added: DepartureBatch[]) => void;
  onDone: () => void;
}) {
  const first = adventures.find((a) => a.id === tripId) ?? adventures[0];
  const [adventureId, setAdventureId] = useState(first?.id ?? '');
  const [maxCapacity, setMaxCapacity] = useState(first?.maxParticipants || 15);
  const [rate, setRate] = useState(first?.price ?? 2500);
  const [dateRows, setDateRows] = useState<DateRow[]>(() => [emptyRow()]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const v = useFormValidation(batchFormSchema, { adventureId, maxCapacity, price: rate });

  const pickTrip = (id: string) => {
    setAdventureId(id);
    const adv = adventures.find((a) => a.id === id);
    if (adv) {
      setRate(adv.price);
      setMaxCapacity(adv.maxParticipants || 15);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rows = dateRows.filter((r) => r.dep || r.ret);
    if (!v.submit()) return;
    const adv = adventures.find((a) => a.id === adventureId);
    // The trip's own coordinator leads its dates; without one, the first admin or coordinator.
    const coordinatorId = adv?.coordinatorId || staff[0]?.id || '';
    if (!adv || !coordinatorId || rows.length === 0) {
      setError('Pick a trip and add at least one departure date.');
      return;
    }
    const rowError = validateRows(rows);
    if (rowError) {
      setError(rowError);
      return;
    }

    setSaving(true);
    setError(null);
    const coordinatorName = staff.find((c) => c.id === coordinatorId)?.name || 'Trail Coordinator';
    const added: DepartureBatch[] = [];
    try {
      for (const r of rows) {
        added.push(
          await createDepartureBatch({
            adventureId: adv.id,
            adventureTitle: adv.title || 'Expedition Route',
            departureDate: r.dep,
            returnDate: r.ret,
            coordinatorId,
            coordinatorName,
            maxCapacity: Number(maxCapacity),
            price: Number(rate),
            status: 'open',
          })
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }

    onSaved(added);
    if (added.length === rows.length) {
      onDone();
      return;
    }
    // Saved dates leave the form, so trying again adds only the rest.
    const savedKeys = new Set(rows.slice(0, added.length).map((r) => r.key));
    setDateRows((current) => {
      const left = current.filter((r) => !savedKeys.has(r.key));
      return left.length ? left : [emptyRow()];
    });
    setError(
      added.length
        ? `Saved ${added.length} of ${rows.length} dates. The rest didn’t save. Try again.`
        : 'Couldn’t save these departures. Try again.'
    );
  };

  const datesToSave = dateRows.filter((r) => r.dep).length;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{error}</p>
      )}
      <div>
        <label className="text-xs font-medium text-forest/75 block mb-1.5">
          Adventure
        </label>
        <select
          required
          value={adventureId}
          onChange={(e) => pickTrip(e.target.value)}
          {...v.field('adventureId')}
          className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
        >
          {adventures.map((adv) => (
            <option key={adv.id} value={adv.id}>
              {adv.title} (₱{adv.price.toLocaleString()})
            </option>
          ))}
        </select>
        <FieldError {...v.errorProps('adventureId')} />
      </div>

      <div>
        <p className="text-xs font-medium text-forest/75 mb-1.5">Departure dates</p>
        <DateRowsEditor rows={dateRows} onChange={setDateRows} />
        <p className="text-sm text-muted mt-1.5">Each date becomes its own departure with the capacity and price below.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-forest/75 block mb-1.5">
            Max slot capacity
          </label>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="100"
            required
            value={maxCapacity}
            onChange={(e) => setMaxCapacity(Number(e.target.value))}
            {...v.field('maxCapacity')}
            className="w-full px-4 py-2 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
          />
          <FieldError {...v.errorProps('maxCapacity')} />
        </div>
        <div>
          <label className="text-xs font-medium text-forest/75 block mb-1.5">
            Price Rate (₱)
          </label>
          <input
            type="number"
            inputMode="decimal"
            min="100"
            step="50"
            required
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            {...v.field('price')}
            className="w-full px-4 py-2 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
          />
          <FieldError {...v.errorProps('price')} />
        </div>
      </div>

      <div className="sheet-actions flex justify-end gap-2 pt-4">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-full border border-forest/20 text-xs font-medium text-forest hover:bg-forest/5 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-medium transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving…' : datesToSave > 1 ? `Schedule ${datesToSave} departures` : 'Schedule departure'}
        </button>
      </div>
    </form>
  );
}

type DateRow = { key: string; dep: string; ret: string };
const emptyRow = (): DateRow => ({ key: Math.random().toString(36).slice(2), dep: '', ret: '' });

function validateRows(rows: DateRow[]): string | null {
  for (const r of rows) {
    const c = check(dateRowSchema, r);
    if (!c.ok) return c.error;
  }
  const deps = rows.map((r) => r.dep);
  if (new Set(deps).size !== deps.length) return 'Two departures have the same start date.';
  return null;
}

// Editable list of departure/return date pairs.
function DateRowsEditor({
  rows,
  onChange,
  allowEmpty = false,
}: {
  rows: DateRow[];
  onChange: (rows: DateRow[]) => void;
  allowEmpty?: boolean;
}) {
  const update = (key: string, patch: Partial<DateRow>) =>
    onChange(
      rows.map((r) => {
        if (r.key !== key) return r;
        const next = { ...r, ...patch };
        // Keep the return date valid when the departure moves past it.
        if (patch.dep && (!next.ret || next.ret < patch.dep)) next.ret = patch.dep;
        return next;
      })
    );
  const remove = (key: string) => onChange(rows.filter((r) => r.key !== key));
  // A row shows its problem when the person leaves one of its date fields, never while picking.
  // The message hides as soon as the row is valid again.
  const [captured, setCaptured] = useState<Record<string, string | undefined>>({});
  const problem = (r: DateRow) => {
    const c = check(dateRowSchema, r);
    return c.ok ? undefined : c.error;
  };
  const touch = (r: DateRow) => setCaptured((m) => ({ ...m, [r.key]: problem(r) }));
  const rowError = (r: DateRow) => (problem(r) ? captured[r.key] ?? null : null);
  const input =
    'w-full px-3 py-2 rounded-xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest';

  return (
    <div className="space-y-2">
      {rows.length > 0 && (
        <div className="grid grid-cols-[1fr_1fr_32px] phone:grid-cols-[1fr_1fr_44px] gap-2 phone:gap-1.5 text-2xs font-medium text-muted">
          <span>Departs</span>
          <span>Returns</span>
          <span />
        </div>
      )}
      {rows.map((r, i) => (
        <div key={r.key}>
        <div className="grid grid-cols-[1fr_1fr_32px] phone:grid-cols-[1fr_1fr_44px] gap-2 phone:gap-1.5 items-center">
          <input
            type="date"
            aria-label={`Departure ${i + 1} start`}
            value={r.dep}
            min={todayPH()}
            onChange={(e) => update(r.key, { dep: e.target.value })}
            onBlur={() => touch(r)}
            aria-invalid={rowError(r) ? true : undefined}
            className={input}
          />
          <input
            type="date"
            aria-label={`Departure ${i + 1} return`}
            value={r.ret}
            min={r.dep || undefined}
            onChange={(e) => update(r.key, { ret: e.target.value })}
            onBlur={() => touch(r)}
            aria-invalid={rowError(r) ? true : undefined}
            className={input}
          />
          {rows.length > 1 || allowEmpty ? (
            <button
              type="button"
              onClick={() => remove(r.key)}
              aria-label={`Remove departure ${i + 1}`}
              className="h-8 w-8 grid place-items-center rounded-lg text-muted hover:text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span />
          )}
        </div>
        {rowError(r) && <span className="mt-1 block text-xs font-medium text-rose-700">{rowError(r)}</span>}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, emptyRow()])}
        className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:text-clay"
      >
        <Plus className="w-3.5 h-3.5" /> Add {rows.length ? 'another' : 'a'} date
      </button>
    </div>
  );
}
