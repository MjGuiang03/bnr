'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import AdventureCard from '@/frontend/components/adventures/AdventureCard';
import Dialog from '@/frontend/components/ui/Dialog';
import { usePhone } from '@/frontend/hooks/usePhone';
import { initializeSampleData } from '@/shared/localStore/demoSeed';
import { getAllAdventures } from '@/frontend/data/client';
import {
  Mountain,
  ArrowLeft,
  Sparkles,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Check,
  Compass
} from 'lucide-react';
import { Adventure } from '@/shared/types';

const DIFFICULTIES = ['All', 'Easy', 'Moderate', 'Hard'];
const SORTS = [
  { id: 'featured', label: 'Featured first' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'duration', label: 'Duration' },
  { id: 'title', label: 'Title (A-Z)' },
];

export default function AdventuresPage() {
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('featured');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    initializeSampleData()
      .then(() => getAllAdventures(true))
      .then((data) => {
        setAdventures(data);
        // "See all" on the home screen links here with a category.
        const wanted = new URLSearchParams(window.location.search).get('category');
        if (wanted && data.some((a) => a.category === wanted)) setActiveCategory(wanted);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(adventures.map((a) => a.category)))];
  }, [adventures]);

  // Filtered & Sorted list
  const filteredAndSorted = useMemo(() => {
    let result = adventures.filter((adv) => {
      const matchCategory = activeCategory === 'All' || adv.category === activeCategory;
      const matchDifficulty = difficultyFilter === 'All' || adv.difficulty === difficultyFilter;
      const matchSearch =
        !searchTerm ||
        adv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        adv.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        adv.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCategory && matchDifficulty && matchSearch;
    });

    if (sortBy === 'price_asc') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'duration') {
      result.sort((a, b) => a.duration - b.duration);
    } else if (sortBy === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [adventures, activeCategory, difficultyFilter, searchTerm, sortBy]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeCategory, difficultyFilter, sortBy]);

  const totalPages = Math.ceil(filteredAndSorted.length / itemsPerPage) || 1;
  // Phones scroll one growing list; larger screens get numbered pages.
  const phone = usePhone();
  const paginatedItems = filteredAndSorted.slice(
    phone ? 0 : (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const listEnd = useRef<HTMLDivElement>(null);
  const hasMore = phone && currentPage < totalPages;
  useEffect(() => {
    const el = listEnd.current;
    if (!hasMore || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setCurrentPage((p) => p + 1),
      { rootMargin: '600px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, currentPage]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersOn = difficultyFilter !== 'All' || sortBy !== 'featured';

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveCategory('All');
    setDifficultyFilter('All');
    setSortBy('featured');
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-sand text-ink font-manrope">
      {/* Phone: search and categories stay under the app bar; grade and sort are in a sheet */}
      <div className="hidden phone:block sticky top-[var(--app-top)] z-20 border-b border-forest/10 bg-sand px-4 pb-2 pt-3">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              aria-label="Search trips"
              placeholder="Search trips or places"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-full border border-forest/20 bg-white pl-11 pr-4 text-forest outline-none focus:border-forest"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-haspopup="dialog"
            aria-label={filtersOn ? 'Filter and sort, active' : 'Filter and sort'}
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border ${
              filtersOn ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-white text-forest'
            }`}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>
        {categories.length > 2 && (
          <div className="chip-row mt-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 font-semibold ${activeCategory === cat ? 'bg-forest text-white' : 'text-forest'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter and sort"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { setDifficultyFilter('All'); setSortBy('featured'); }}
              className="flex-1 rounded-full border border-forest/20 bg-white py-3 font-semibold"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="flex-[2] rounded-full bg-forest py-3 font-semibold text-white"
            >
              Show {filteredAndSorted.length} {filteredAndSorted.length === 1 ? 'trip' : 'trips'}
            </button>
          </div>
        }
      >
        <h3 id="sheet-grade" className="mb-2 text-sm font-semibold">Difficulty</h3>
        <div role="radiogroup" aria-labelledby="sheet-grade" className="grid grid-cols-4 gap-2">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={difficultyFilter === d}
              onClick={() => setDifficultyFilter(d)}
              className={`rounded-full border text-sm font-semibold ${
                difficultyFilter === d ? 'border-forest bg-forest text-white' : 'border-forest/20 bg-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <h3 id="sheet-sort" className="mb-1 mt-5 text-sm font-semibold">Sort by</h3>
        <div role="radiogroup" aria-labelledby="sheet-sort" className="divide-y divide-forest/10">
          {SORTS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={sortBy === id}
              onClick={() => setSortBy(id)}
              className="flex min-h-[48px] w-full items-center justify-between text-left text-base"
            >
              {label}
              {sortBy === id && <Check className="h-5 w-5" />}
            </button>
          ))}
        </div>
      </Dialog>

      {/* Top Banner */}
      <div className="phone:hidden bg-forest text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-moss/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto">
          {/* Navigation link back */}
          <div className="mb-6">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 text-xs font-semibold text-moss/80 hover:text-moss transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to home
            </Link>
          </div>

          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-moss mb-4">
              <Sparkles className="w-3.5 h-3.5 text-moss" />
              Curated open trails
            </div>
            <h1 className="font-display font-medium text-4xl sm:text-6xl text-white tracking-tight leading-[1.05]">
              All expeditions
            </h1>
            <p className="text-sm sm:text-base text-white/70 mt-3 leading-relaxed">
              Find your next journey across the archipelago — summit ascents, subterranean caving, coastal conservation, and sacred ridge walks.
            </p>

            {/* Live Search Input */}
            <div className="mt-8 max-w-xl mx-auto relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/70 z-10 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by mountain peak, province, or activity..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-full bg-white/10 border border-white/20 text-white placeholder-white/50 text-sm focus:outline-none focus:ring-2 focus:ring-moss transition-colors"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors duration-200 ${
                    activeCategory === cat
                      ? 'bg-moss text-forest shadow-sm scale-105'
                      : 'bg-white/10 text-white/80 border border-white/15 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 phone:px-4 phone:py-4 phone:space-y-4">
        {/* Secondary Controls Bar: Difficulty + Sort + Count */}
        <div className="phone:hidden flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-forest/10 shadow-sm">
          {/* Difficulty Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted flex items-center gap-1 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-forest" /> Grade:
            </span>
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 ${
                  difficultyFilter === diff
                    ? 'bg-forest text-white shadow-sm'
                    : 'bg-sand text-forest/80 hover:bg-forest/10'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          {/* Sort Dropdown & Count */}
          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <span className="text-xs font-semibold text-muted">
              {filteredAndSorted.length} Trail{filteredAndSorted.length === 1 ? '' : 's'} Found
            </span>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-forest/15 bg-sand/60 text-xs font-semibold text-forest focus:outline-none"
              >
                {SORTS.map(({ id, label }) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Catalog Grid */}
        {loading ? (
          <div className="text-center py-24">
            <Mountain className="w-10 h-10 text-forest mx-auto mb-3" />
            <p className="text-sm font-semibold text-forest">Loading available expeditions</p>
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-forest/10 p-8 max-w-md mx-auto shadow-sm">
            <div className="w-12 h-12 rounded-full bg-forest/10 text-forest flex items-center justify-center mx-auto mb-4">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-semibold text-forest mb-1">
              No matching expeditions
            </h3>
            <p className="text-xs text-muted mb-5">
              No trails matched your search or filters. Try adjusting your keywords or category selection.
            </p>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 phone:grid-cols-1 phone:gap-4">
              {paginatedItems.map((adventure) => (
                <AdventureCard key={adventure.id} adventure={adventure} />
              ))}
            </div>

            {hasMore && <div ref={listEnd} className="h-px" />}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="phone:hidden flex items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-2.5 rounded-full bg-white border border-forest/15 text-forest disabled:opacity-30 hover:bg-forest/5 transition-colors shadow-sm"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 px-3">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors ${
                        currentPage === pageNum
                          ? 'bg-forest text-white shadow-sm'
                          : 'bg-white border border-forest/15 text-forest hover:bg-forest/5'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-2.5 rounded-full bg-white border border-forest/15 text-forest disabled:opacity-30 hover:bg-forest/5 transition-colors shadow-sm"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
