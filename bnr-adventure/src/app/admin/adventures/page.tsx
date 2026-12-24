'use client';

import { AdminTripCardsSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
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
  getAllAdventures,
  createAdventure,
  deleteAdventure,
  updateAdventure,
  getAllDepartureBatches,
  createDepartureBatch,
  getAllUsers,
} from '@/frontend/data/client';
import { Adventure, DepartureBatch, User, durationText } from '@/shared/types';
import Dialog from '@/frontend/components/ui/Dialog';
import AdventureMediaFields from '@/frontend/components/admin/AdventureMediaFields';
import { useConfirm } from '@/frontend/components/ui/useConfirm';
import { friendlyError, ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';
import TripForm, { TripDraft, tripDuration } from '@/frontend/components/admin/TripForm';
import { cleanDrivers, cleanJumpOff, cleanPickups } from '@/frontend/components/admin/TripLogisticsFields';

import { batchFormSchema, dateRowSchema, check, todayPH } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
export default function AdminAdventuresPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Create Adventure Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  // Bumped each time the modal opens so the form starts fresh.
  const [createFormKey, setCreateFormKey] = useState(0);
  const openCreateModal = () => {
    setCreateError(null);
    setNewAdvDates([]);
    setNewPhotos([]);
    setNewVideoUrl('');
    setCreateFormKey((k) => k + 1);
    setIsCreateModalOpen(true);
  };

  // Create Batch Modal
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();
  const [selectedAdventureId, setSelectedAdventureId] = useState('');
  const [dateRows, setDateRows] = useState<DateRow[]>([emptyRow()]);
  // Media for a new adventure: photos[0] is the cover.
  const [newPhotos, setNewPhotos] = useState<string[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  // Optional departure dates entered while creating a new adventure.
  const [newAdvDates, setNewAdvDates] = useState<DateRow[]>([]);
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState('');
  const [maxCapacity, setMaxCapacity] = useState(15);
  const [rate, setRate] = useState(2500);
  const batchV = useFormValidation(batchFormSchema, { adventureId: selectedAdventureId, maxCapacity, price: rate });

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [advList, batchList, userList] = await Promise.all([
        getAllAdventures(false),
        getAllDepartureBatches(),
        getAllUsers(),
      ]);
      setAdventures(advList);
      setBatches(batchList);

      const staff = userList.filter((u) => u.role === 'COORDINATOR' || u.role === 'ADMIN');
      setCoordinators(staff);

      if (advList.length > 0 && !selectedAdventureId) {
        setSelectedAdventureId(advList[0].id);
        setRate(advList[0].price);
        setMaxCapacity(advList[0].maxParticipants || 15);
      }
      if (staff.length > 0) {
        if (!selectedCoordinatorId) setSelectedCoordinatorId(staff[0].id);
      }
    } catch (e) {
      setLoadError(friendlyError(e, 'We couldn’t load adventures.'));
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- Adventure Handlers ---
  const handleToggleActive = async (adv: Adventure, nextActive: boolean) => {
    setActionLoading(adv.id);
    setListError(null);
    try {
      await updateAdventure(adv.id, { active: nextActive });
      await loadData();
    } catch (e) {
      console.error(e);
      // For example: a trip can't open for booking without its packing & assembly details.
      setListError(`“${adv.title}”: ${ruleOrFriendlyError(e, 'We couldn’t change this trip. Try again.')}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteAdventure = async (id: string, title: string) => {
    if (!(await confirm({ title: `Delete "${title}"?`, message: 'Joiners will no longer see this trip. Its bookings, payments and reviews are kept.', confirmLabel: 'Delete', danger: true }))) return;
    setListError(null);
    try {
      await deleteAdventure(id);
      await loadData();
    } catch (e) {
      console.error(e);
      setListError(ruleOrFriendlyError(e, `We couldn’t delete "${title}". Try again.`));
    }
  };

  const handleCreateSubmit = async (draft: TripDraft) => {
    setCreateError(null);

    // Checks the browser can't do on its own; messages say what to fix.
    if (!draft.title) return setCreateError('Give the trip a name.');
    if (!draft.price || draft.price < 1) return setCreateError('Enter a price per joiner.');
    if (!draft.location) return setCreateError('Add where the trip goes.');
    const datesToAdd = newAdvDates.filter((r) => r.dep || r.ret);
    const rowError = validateRows(datesToAdd);
    if (rowError) return setCreateError(rowError);

    setSubmitting(true);
    try {
      const userStr = localStorage.getItem('bnr-current-user');
      const fallbackUserId = userStr ? JSON.parse(userStr).id : 'user-1';
      const assignedGuideId = draft.coordinatorId || fallbackUserId;
      const { label: durationLabel, minutes } = tripDuration(draft);

      const created = await createAdventure(
        {
          title: draft.title,
          description: draft.description,
          imageUrl:
            newPhotos[0] ||
            'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800',
          images: newPhotos.slice(1),
          videoUrl: newVideoUrl || undefined,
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
          coordinatorId: assignedGuideId,
        },
        assignedGuideId
      );

      const coord = coordinators.find((c) => c.id === assignedGuideId);
      for (const r of datesToAdd) {
        await createDepartureBatch({
          adventureId: created.id,
          adventureTitle: created.title,
          departureDate: r.dep,
          returnDate: r.ret,
          coordinatorId: assignedGuideId,
          coordinatorName: coord?.name || 'Trail Coordinator',
          maxCapacity: created.maxParticipants,
          price: created.price,
          status: 'open',
        });
      }
      setNewAdvDates([]);
      setNewPhotos([]);
      setNewVideoUrl('');

      setIsCreateModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setCreateError(friendlyError(err, 'We couldn’t save this trip. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  // --- Batch Handlers ---
  const handleAdventureChange = (advId: string) => {
    setSelectedAdventureId(advId);
    const adv = adventures.find((a) => a.id === advId);
    if (adv) {
      setRate(adv.price);
      setMaxCapacity(adv.maxParticipants || 15);
      if (adv.coordinatorId) setSelectedCoordinatorId(adv.coordinatorId);
    }
  };

  const openBatchModal = (advId?: string) => {
    const id = advId || selectedAdventureId || adventures[0]?.id || '';
    if (id) handleAdventureChange(id);
    setDateRows([emptyRow()]);
    setBatchError(null);
    setIsBatchModalOpen(true);
  };

  // The trip detail page links here as /admin/adventures?addDates=<id> to open this modal.
  useEffect(() => {
    if (loading) return;
    const params = new URLSearchParams(window.location.search);
    const advId = params.get('addDates');
    if (!advId || !adventures.some((a) => a.id === advId)) return;
    openBatchModal(advId);
    window.history.replaceState(null, '', window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const rows = dateRows.filter((r) => r.dep || r.ret);
    if (!batchV.submit()) return;
    if (!selectedAdventureId || !selectedCoordinatorId || rows.length === 0) {
      setBatchError('Pick a trip and add at least one departure date.');
      return;
    }
    const rowError = validateRows(rows);
    if (rowError) {
      setBatchError(rowError);
      return;
    }

    const adv = adventures.find((a) => a.id === selectedAdventureId);
    const coord = coordinators.find((c) => c.id === selectedCoordinatorId);

    try {
      for (const r of rows) {
        await createDepartureBatch({
          adventureId: selectedAdventureId,
          adventureTitle: adv?.title || 'Expedition Route',
          departureDate: r.dep,
          returnDate: r.ret,
          coordinatorId: selectedCoordinatorId,
          coordinatorName: coord?.name || 'Trail Coordinator',
          maxCapacity: Number(maxCapacity),
          price: Number(rate),
          status: 'open',
        });
      }

      setIsBatchModalOpen(false);
      setBatchError(null);
      setDateRows([emptyRow()]);
      await loadData();
    } catch (e) {
      console.error(e);
      setBatchError('Couldn’t save these departures. Try again.');
    }
  };

  // --- Computed Metrics & Filtering ---
  const categories = [
    'All',
    ...Array.from(new Set(adventures.map((a) => a.category).filter(Boolean))),
  ];

  const filteredAdventures = adventures.filter((adv) => {
    const matchCat = categoryFilter === 'All' || adv.category === categoryFilter;
    const guideName = coordinators.find((c) => c.id === adv.coordinatorId)?.name || '';
    const matchSearch =
      !searchTerm ||
      adv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      adv.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guideName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });


  const todayISO = new Date().toISOString().slice(0, 10);
  const upcomingBatches = batches.filter((b) => b.departureDate.slice(0, 10) >= todayISO && b.status !== 'cancelled' && b.status !== 'completed');
  const countUpcomingDates = upcomingBatches.length;
  const countSoldOut = upcomingBatches.filter((b) => b.status === 'sold_out').length;
  const totalBookedSeats = upcomingBatches.reduce((sum, b) => sum + (b.bookedSlots || 0), 0);
  const activeRoutesCount = adventures.filter((a) => a.active).length;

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
            onClick={loadData}
            className="p-2.5 rounded-xl border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
            title="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center fab gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-white hover:bg-forest-light transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add adventure</span>
          </button>
        </div>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadData} retrying={loading} />}
      {listError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{listError}</p>
      )}

      {/* ── KPI METRICS ── */}
      <div className="snap-row [--snap:44%] grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Active adventures</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {activeRoutesCount} <span className="text-sm font-normal text-muted">/ {adventures.length}</span>
          </div>
          <p className="text-sm text-muted mt-0.5">Open for booking</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Upcoming dates</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {countUpcomingDates}
          </div>
          <p className="text-sm text-muted mt-0.5">Across all adventures</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Seats booked</p>
          <div className="font-display text-2xl font-medium tabular-nums text-forest">
            {totalBookedSeats}
          </div>
          <p className="text-sm text-muted mt-0.5">On upcoming dates</p>
        </div>

        <div className="bg-white rounded-2xl border border-forest/10 px-4 py-3 phone:px-3.5 phone:py-3">
          <p className="text-sm text-muted mb-1">Sold-out dates</p>
          <div className="font-display text-2xl font-medium tabular-nums text-clay">
            {countSoldOut}
          </div>
          <p className="text-sm text-muted mt-0.5">No seats left</p>
        </div>
      </div>

      {/* ── SEARCH & FILTER BAR ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-forest/10 phone:gap-3 phone:rounded-none phone:border-0 phone:bg-transparent phone:p-0">
        {/* Search + Contextual Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:justify-end">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search route, location, guide…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-sand/50 border border-forest/15 text-xs text-forest outline-none focus:border-forest"
            />
          </div>

            <div className="chip-row flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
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

      {/* ── ADVENTURE CARDS: one per trip, with all of its dates ── */}
        <>
          {loading ? (
            <AdminTripCardsSkeleton />
          ) : filteredAdventures.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 phone:grid-cols-1 phone:gap-3">
              {filteredAdventures.map((adv) => {
                const linkedBatches = batches.filter((b) => b.adventureId === adv.id);
                const today = new Date().toISOString().slice(0, 10);
                const upcoming = linkedBatches
                  .filter((b) => b.departureDate >= today && b.status !== 'cancelled' && b.status !== 'completed')
                  .sort((x, y) => x.departureDate.localeCompare(y.departureDate));
                const upcomingCount = upcoming.length;
                const nextBatch = upcoming.find((b) => b.status !== 'sold_out') || upcoming[0] || linkedBatches[0];
                const booked = nextBatch ? nextBatch.bookedSlots : 0;
                const capacity = nextBatch ? nextBatch.maxCapacity : adv.maxParticipants;
                const occupancyPct = capacity > 0 ? Math.round((booked / capacity) * 100) : 0;

                return (
                  <div
                    key={adv.id}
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
                        <img
                          src={adv.imageUrl}
                          alt={adv.title}
                          className="w-full h-full object-cover"
                        />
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
                            disabled={actionLoading === adv.id}
                            onChange={(e) => handleToggleActive(adv, e.target.value === 'open')}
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
                          onClick={() => openBatchModal(adv.id)}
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
                          onClick={() => handleDeleteAdventure(adv.id, adv.title)}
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
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-forest/10 py-10 text-center text-xs text-muted">
              No adventures found matching your criteria.
            </div>
          )}
        </>

      {/* ── CREATE ADVENTURE MODAL ── */}
      <Dialog
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add a trip"
        description="Publish a hike, cave trip or community trip."
        size="lg"
        dismissible={false}
      >
        <TripForm
          key={createFormKey}
          coordinators={coordinators}
          knownLocations={Array.from(new Set(adventures.map((a) => a.location).filter(Boolean)))}
          knownCategories={adventures.map((a) => a.category)}
          submitting={submitting}
          error={createError}
          onSubmit={handleCreateSubmit}
          onCancel={() => setIsCreateModalOpen(false)}
          mediaSlot={
            <AdventureMediaFields
              photos={newPhotos}
              onPhotosChange={setNewPhotos}
              videoUrl={newVideoUrl}
              onVideoChange={setNewVideoUrl}
            />
          }
          datesSlot={<DateRowsEditor rows={newAdvDates} onChange={setNewAdvDates} allowEmpty />}
        />
      </Dialog>

      {/* ── SCHEDULE NEW BATCH MODAL ── */}
      <Dialog
        open={isBatchModalOpen}
        onClose={() => { setIsBatchModalOpen(false); setBatchError(null); }}
        title="Schedule a departure"
        dismissible={false}
      >
            <form onSubmit={handleCreateBatch} noValidate className="space-y-4">
              {batchError && (
                <p role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{batchError}</p>
              )}
              <div>
                <label className="text-xs font-medium text-forest/75 block mb-1.5">
                  Adventure
                </label>
                <select
                  required
                  value={selectedAdventureId}
                  onChange={(e) => handleAdventureChange(e.target.value)}
                  {...batchV.field('adventureId')}
                  className="w-full px-4 py-2.5 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                >
                  {adventures.map((adv) => (
                    <option key={adv.id} value={adv.id}>
                      {adv.title} (₱{adv.price.toLocaleString()})
                    </option>
                  ))}
                </select>
                <FieldError {...batchV.errorProps('adventureId')} />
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
                    {...batchV.field('maxCapacity')}
                    className="w-full px-4 py-2 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...batchV.errorProps('maxCapacity')} />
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
                    {...batchV.field('price')}
                    className="w-full px-4 py-2 rounded-2xl border border-forest/20 bg-white text-xs font-medium text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                  />
                  <FieldError {...batchV.errorProps('price')} />
                </div>
              </div>

              <div className="sheet-actions flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => { setIsBatchModalOpen(false); setBatchError(null); }}
                  className="px-4 py-2 rounded-full border border-forest/20 text-xs font-medium text-forest hover:bg-forest/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-medium transition-colors"
                >
                  {dateRows.filter((r) => r.dep).length > 1
                    ? `Schedule ${dateRows.filter((r) => r.dep).length} departures`
                    : 'Schedule departure'}
                </button>
              </div>
            </form>
      </Dialog>
      {confirmDialog}
    </main>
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
