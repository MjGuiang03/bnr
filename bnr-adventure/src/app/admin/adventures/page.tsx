'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Mountain,
  Plus,
  Search,
  MapPin,
  Clock,
  Users,
  Edit,
  Trash2,
  X,
  CalendarDays,
  Calendar,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import {
  getAllAdventures,
  createAdventure,
  deleteAdventure,
  updateAdventure,
  getAllDepartureBatches,
  createDepartureBatch,
  updateDepartureBatch,
  deleteDepartureBatch,
  getAllUsers,
} from '@/lib/db';
import { Adventure, DepartureBatch, User } from '@/types';

export default function AdminAdventuresPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [batches, setBatches] = useState<DepartureBatch[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'routes' | 'batches'>('routes');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [batchStatusFilter, setBatchStatusFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Create Adventure Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    imageUrl: '',
    category: 'Hiking',
    price: '',
    duration: '',
    maxParticipants: '',
    difficulty: 'Moderate' as 'Easy' | 'Moderate' | 'Hard',
    location: '',
    includes: 'Accredited Guide, DENR Permits, Environmental Fees',
    requirements: 'Trek shoes, 2L water, Trail snacks',
    coordinatorId: '',
    featured: false,
    active: true,
  });

  // Create Batch Modal
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [selectedAdventureId, setSelectedAdventureId] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [selectedCoordinatorId, setSelectedCoordinatorId] = useState('');
  const [maxCapacity, setMaxCapacity] = useState(15);
  const [rate, setRate] = useState(2500);

  const loadData = async () => {
    setLoading(true);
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
        if (!formData.coordinatorId) {
          setFormData((prev) => ({ ...prev, coordinatorId: staff[0].id }));
        }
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

  // --- Adventure Handlers ---
  const handleToggleActive = async (adv: Adventure, nextActive: boolean) => {
    setActionLoading(adv.id);
    try {
      await updateAdventure(adv.id, { active: nextActive });
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteAdventure = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await deleteAdventure(id);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const userStr = localStorage.getItem('bnr-current-user');
      const fallbackUserId = userStr ? JSON.parse(userStr).id : 'user-1';
      const assignedGuideId = formData.coordinatorId || fallbackUserId;

      await createAdventure(
        {
          title: formData.title,
          description: formData.description,
          imageUrl:
            formData.imageUrl ||
            'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800',
          category: formData.category,
          price: Number(formData.price) || 2500,
          duration: Number(formData.duration) * 60 || 480,
          maxParticipants: Number(formData.maxParticipants) || 15,
          difficulty: formData.difficulty,
          location: formData.location || 'Philippines',
          includes: formData.includes
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          requirements: formData.requirements
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          featured: formData.featured,
          active: formData.active,
          coordinatorId: assignedGuideId,
        },
        assignedGuideId
      );

      setIsCreateModalOpen(false);
      setFormData({
        title: '',
        description: '',
        imageUrl: '',
        category: 'Hiking',
        price: '',
        duration: '',
        maxParticipants: '',
        difficulty: 'Moderate',
        location: '',
        includes: 'Accredited Guide, DENR Permits, Environmental Fees',
        requirements: 'Trek shoes, 2L water, Trail snacks',
        coordinatorId: coordinators[0]?.id || '',
        featured: false,
        active: true,
      });
      await loadData();
    } catch (err) {
      console.error(err);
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

      setIsBatchModalOpen(false);
      setDepartureDate('');
      setReturnDate('');
      setActiveTab('batches');
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to schedule departure batch.');
    }
  };

  const handleBatchStatusChange = async (batchId: string, status: DepartureBatch['status']) => {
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

  const handleDeleteBatch = async (batchId: string) => {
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

  const filteredBatches = batches.filter((b) => {
    const matchStatus = batchStatusFilter === 'all' || b.status === batchStatusFilter;
    const matchSearch =
      !searchTerm ||
      b.adventureTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.coordinatorName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const countOpenBatches = batches.filter((b) => b.status === 'open').length;
  const countSoldOut = batches.filter((b) => b.status === 'sold_out').length;
  const totalBookedSeats = batches.reduce((sum, b) => sum + (b.bookedSlots || 0), 0);
  const activeRoutesCount = adventures.filter((a) => a.active).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-manrope">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
            Expeditions, Slots &amp; Schedules
          </p>
          <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
            Adventures &amp; Schedules
          </h1>
          <p className="text-xs text-[#667068] mt-1">
            Manage expedition routes, assign lead guides, monitor slot availability, and schedule weekend departure batches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-[#183a2b] transition-all shadow-sm"
            title="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsBatchModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#183a2b]/20 bg-white px-4 py-2.5 text-xs font-bold text-[#183a2b] shadow-sm hover:bg-[#f4f0e6] transition-all"
          >
            <CalendarDays className="w-4 h-4 text-[#c56a43]" />
            <span>Schedule Batch</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#183a2b] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#285740] transition-all"
          >
            <Plus className="w-4 h-4 text-[#d7dfc8]" />
            <span>Add Adventure</span>
          </button>
        </div>
      </div>

      {/* ── KPI METRICS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Active Routes</span>
            <Mountain className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {activeRoutesCount} <span className="text-sm font-normal text-[#667068]">/ {adventures.length}</span>
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Published on explorer catalog</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Open Batches</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-700">
            {countOpenBatches}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Accepting hiker slots</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Booked Slots</span>
            <Users className="w-4 h-4 text-[#183a2b]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#183a2b]">
            {totalBookedSeats}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Across {batches.length} scheduled batches</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#667068] text-xs mb-2">
            <span className="font-bold uppercase tracking-wider">Sold Out</span>
            <XCircle className="w-4 h-4 text-[#c56a43]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#c56a43]">
            {countSoldOut}
          </div>
          <p className="text-[10px] text-[#667068] mt-1">Quota &amp; van capacity full</p>
        </div>
      </div>

      {/* ── VIEW TABS + SEARCH & FILTER BAR ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#183a2b]/10 shadow-sm">
        {/* View Switcher */}
        <div className="flex gap-1 bg-[#f4f0e6] p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('routes')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'routes'
                ? 'bg-[#183a2b] text-white shadow-sm'
                : 'text-[#667068] hover:text-[#183a2b]'
            }`}
          >
            Expedition Routes ({adventures.length})
          </button>
          <button
            onClick={() => setActiveTab('batches')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'batches'
                ? 'bg-[#183a2b] text-white shadow-sm'
                : 'text-[#667068] hover:text-[#183a2b]'
            }`}
          >
            Departure Batches ({batches.length})
          </button>
        </div>

        {/* Search + Contextual Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:justify-end">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#667068] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search route, location, guide..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f4f0e6]/50 border border-[#183a2b]/15 text-xs text-[#183a2b] outline-none focus:border-[#183a2b]"
            />
          </div>

          {activeTab === 'routes' ? (
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-all ${
                    categoryFilter === cat
                      ? 'bg-[#183a2b] text-white'
                      : 'bg-white text-[#667068] border border-[#183a2b]/15 hover:bg-gray-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open' },
                { id: 'almost_full', label: 'Almost Full' },
                { id: 'sold_out', label: 'Sold Out' },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setBatchStatusFilter(id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-all ${
                    batchStatusFilter === id
                      ? 'bg-[#183a2b] text-white'
                      : 'bg-white text-[#667068] border border-[#183a2b]/15 hover:bg-gray-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── TAB 1: EXPEDITION ROUTES CARDS (WITH SLOTS, OPEN STATUS & ASSIGNED GUIDE) ── */}
      {activeTab === 'routes' && (
        <>
          {loading ? (
            <div className="py-20 text-center text-xs text-[#667068]">
              Loading expedition records...
            </div>
          ) : filteredAdventures.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAdventures.map((adv) => {
                const linkedBatches = batches.filter((b) => b.adventureId === adv.id);
                const nextBatch = linkedBatches.find((b) => b.status === 'open') || linkedBatches[0];
                const booked = nextBatch ? nextBatch.bookedSlots : 0;
                const capacity = nextBatch ? nextBatch.maxCapacity : adv.maxParticipants;
                const occupancyPct = capacity > 0 ? Math.round((booked / capacity) * 100) : 0;

                return (
                  <div
                    key={adv.id}
                    className="bg-white rounded-3xl border border-[#183a2b]/10 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Cover Image & Badges */}
                      <div className="relative h-44 bg-[#183a2b]/10 overflow-hidden">
                        <img
                          src={adv.imageUrl}
                          alt={adv.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-full bg-[#183a2b]/85 text-[#d7dfc8] text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                            {adv.category}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${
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
                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border focus:outline-none cursor-pointer shadow-sm ${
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
                      <div className="p-5 space-y-4">
                        <div>
                          <h3 className="font-display text-lg font-bold text-[#183a2b] leading-snug">
                            {adv.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#667068] mt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                              {adv.location}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              {Math.round(adv.duration / 60)} hrs
                            </span>
                          </div>
                        </div>

                        {/* Slot Availability */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#667068] flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-[#183a2b]" /> Slot Availability:
                            </span>
                            <span className="font-bold text-[#183a2b]">
                              {booked} / {capacity} Pax ({capacity - booked > 0 ? `${capacity - booked} left` : 'Full'})
                            </span>
                          </div>
                          <div className="w-full bg-[#f4f0e6] h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                occupancyPct >= 100
                                  ? 'bg-rose-600'
                                  : occupancyPct >= 75
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                              }`}
                              style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                            />
                          </div>
                          {nextBatch && (
                            <span className="text-[10px] text-[#667068] block">
                              Next Departure:{' '}
                              <strong className="text-[#183a2b]">
                                {new Date(nextBatch.departureDate).toLocaleDateString('en-PH', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="px-5 py-4 bg-[#faf8f5] border-t border-[#183a2b]/10 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#667068] block">
                          Rate
                        </span>
                        <span className="font-display font-bold text-base text-[#183a2b]">
                          ₱{adv.price.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/adventures/${adv.id}`}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#183a2b]/20 bg-white hover:bg-[#183a2b] hover:text-white text-[#183a2b] font-bold transition-all text-xs"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDeleteAdventure(adv.id, adv.title)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete adventure"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#183a2b]/10 py-16 text-center text-xs text-[#667068] shadow-sm">
              No adventures found matching your criteria.
            </div>
          )}
        </>
      )}

      {/* ── TAB 2: DEPARTURE BATCHES GRID ── */}
      {activeTab === 'batches' && (
        <>
          {loading ? (
            <div className="py-20 text-center text-xs font-semibold text-[#667068]">
              Loading departure schedules...
            </div>
          ) : filteredBatches.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-16 text-center shadow-sm">
              <CalendarDays className="w-12 h-12 text-[#183a2b]/30 mx-auto mb-3" />
              <h3 className="font-display text-xl font-bold text-[#183a2b]">
                No Scheduled Batches Found
              </h3>
              <p className="text-xs text-[#667068] mt-1 mb-6">
                Schedule a weekend departure batch to begin accepting reservations for this trail.
              </p>
              <button
                onClick={() => setIsBatchModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider"
              >
                <Plus className="w-4 h-4 text-[#d7dfc8]" />
                Schedule First Batch
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBatches.map((batch) => {
                const occupancyPct = Math.round(
                  ((batch.bookedSlots || 0) / batch.maxCapacity) * 100
                );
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

                      <div className="flex items-center gap-2 text-xs text-[#667068] mb-4">
                        <Calendar className="w-3.5 h-3.5 text-[#c56a43] shrink-0" />
                        <span>
                          {new Date(batch.departureDate).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                          {' – '}
                          {new Date(batch.returnDate).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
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
                              isFull
                                ? 'bg-rose-600'
                                : occupancyPct >= 75
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                            }`}
                            style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#183a2b]/10 flex items-center justify-between">
                      <div className="font-display font-bold text-base text-[#183a2b]">
                        ₱{batch.price.toLocaleString()}
                        <span className="text-[10px] font-normal text-[#667068] block">
                          per explorer
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={batch.status}
                          disabled={actionLoading === batch.id}
                          onChange={(e) => handleBatchStatusChange(batch.id, e.target.value as any)}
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
                          onClick={() => handleDeleteBatch(batch.id)}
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
        </>
      )}

      {/* ── CREATE ADVENTURE MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#faf8f5] rounded-[28px] border border-[#183a2b]/15 p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#183a2b]/10 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#183a2b]">
                  Add New Expedition Route
                </h2>
                <p className="text-xs text-[#667068] mt-0.5">
                  Publish a mountain trek, cave exploration, or community trip
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs font-manrope">
              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Adventure Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mt. Pulag Akiki-Ambangeg Circuit"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none focus:border-[#183a2b]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  >
                    <option value="Hiking">Hiking</option>
                    <option value="Community">Community</option>
                    <option value="Caving">Caving</option>
                    <option value="Camping">Camping</option>
                    <option value="Waterfalls">Waterfalls</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Difficulty Grade
                  </label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) =>
                      setFormData({ ...formData, difficulty: e.target.value as any })
                    }
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  >
                    <option value="Easy">Easy (Beginner)</option>
                    <option value="Moderate">Moderate (Intermediate)</option>
                    <option value="Hard">Hard (Major Climb)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Rate (₱ PHP) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="2500"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Duration (Hours)
                  </label>
                  <input
                    type="number"
                    placeholder="8"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                    Max Slots (Pax)
                  </label>
                  <input
                    type="number"
                    placeholder="15"
                    value={formData.maxParticipants}
                    onChange={(e) =>
                      setFormData({ ...formData, maxParticipants: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Location (Province / Peak) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Benguet & Nueva Vizcaya, Philippines"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Cover Photo Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Description / Itinerary Summary
                </label>
                <textarea
                  rows={3}
                  placeholder="Write an inviting, thoughtful overview of this trail experience..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-3 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Inclusions (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.includes}
                  onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-2.5 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-[#183a2b] mb-1">
                  Requirements (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  className="w-full rounded-xl border border-[#183a2b]/20 bg-white p-2.5 text-sm text-[#183a2b] outline-none"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                    className="rounded text-[#183a2b] focus:ring-[#183a2b]"
                  />
                  <span className="font-bold text-[#183a2b]">Open for Booking</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="rounded text-[#183a2b] focus:ring-[#183a2b]"
                  />
                  <span className="font-bold text-[#183a2b]">Feature on Landing Page</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-[#183a2b]/10">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#183a2b]/20 text-[#183a2b] font-bold hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#183a2b] text-white font-bold hover:bg-[#285740] shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Save & Publish Adventure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SCHEDULE NEW BATCH MODAL ── */}
      {isBatchModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsBatchModalOpen(false)}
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
                onClick={() => setIsBatchModalOpen(false)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-4">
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
                  onClick={() => setIsBatchModalOpen(false)}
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
