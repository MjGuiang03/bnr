'use client';

// Explore's search, filters and pages. The trips come from the server page (page.tsx), already in the
// HTML; this part narrows and pages them in the browser, with the shared list tools (ADR-034).
import { memo, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AdventureCard from '@/frontend/components/adventures/AdventureCard';
import Dialog from '@/frontend/components/ui/Dialog';
import Pagination from '@/frontend/components/ui/Pagination';
import SearchInput from '@/frontend/components/ui/SearchInput';
import { useClientList } from '@/frontend/hooks/useClientList';
import { useUrlSearch } from '@/frontend/hooks/useUrlSearch';
import { CARDS_PER_PAGE } from '@/shared/config/pagination';
import { ArrowLeft, Sparkles, RefreshCw, SlidersHorizontal, Check, Compass } from 'lucide-react';
import type { Adventure } from '@/shared/types';

const DIFFICULTIES = ['All', 'Easy', 'Moderate', 'Hard'];
const SORTS = [
  { id: 'featured', label: 'Featured first' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'duration', label: 'Duration' },
  { id: 'title', label: 'Title (A-Z)' },
];
/** "Featured first" keeps the server's order. */
const SORTERS: Record<string, ((a: Adventure, b: Adventure) => number) | undefined> = {
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  duration: (a, b) => a.duration - b.duration,
  title: (a, b) => a.title.localeCompare(b.title),
};

/** What the search box finds a trip by. */
const tripText = (a: Adventure) => `${a.title} ${a.location} ${a.description}`;

/** The cards of one page. Memoized: typing in the search box re-renders them only when the results change. */
const TripCards = memo(function TripCards({ trips }: { trips: Adventure[] }) {
  // The first row is on screen when the page opens: its photos load first.
  return trips.map((adventure, i) => <AdventureCard key={adventure.id} adventure={adventure} eager={i < 3} />);
});

export default function ExploreTrips({ trips }: { trips: Adventure[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  // undefined: no category picked yet, so the one in the link applies.
  const [pickedCategory, setPickedCategory] = useState<string>();
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => ['All', ...Array.from(new Set(trips.map((a) => a.category)))], [trips]);

  // "See all" on the home screen links here with ?category=. Read once, without an effect: the server
  // render has no URL (null), so the category applies right after the page loads.
  const urlSearch = useUrlSearch();
  const linkedCategory = urlSearch === null ? null : new URLSearchParams(urlSearch).get('category');
  const activeCategory =
    pickedCategory ?? (linkedCategory && categories.includes(linkedCategory) ? linkedCategory : 'All');

  const filter = useMemo(() => {
    if (activeCategory === 'All' && difficultyFilter === 'All') return undefined;
    return (a: Adventure) =>
      (activeCategory === 'All' || a.category === activeCategory) &&
      (difficultyFilter === 'All' || a.difficulty === difficultyFilter);
  }, [activeCategory, difficultyFilter]);

  // A new search, category, grade or sort goes back to page 1.
  const list = useClientList(trips, {
    query: searchTerm,
    text: tripText,
    filter,
    sort: SORTERS[sortBy],
    pageSize: CARDS_PER_PAGE,
    resetKey: `${activeCategory}|${difficultyFilter}|${sortBy}`,
  });

  const filtersOn = difficultyFilter !== 'All' || sortBy !== 'featured';

  const handleResetFilters = () => {
    setSearchTerm('');
    setPickedCategory('All');
    setDifficultyFilter('All');
    setSortBy('featured');
  };

  return (
    <div className="min-h-screen bg-sand text-ink font-manrope">
      {/* Phone: search and categories stay under the app bar; grade and sort are in a sheet */}
      <div className="hidden phone:block sticky top-[var(--app-top)] z-20 border-b border-forest/10 bg-sand px-4 pb-2 pt-3">
        <div className="flex gap-2">
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            label="Search trips"
            placeholder="Search trips or places"
            className="min-w-0 flex-1"
            inputClassName="w-full rounded-full border border-forest/20 bg-white pl-10 pr-11 text-forest outline-none focus:border-forest"
          />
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
                onClick={() => setPickedCategory(cat)}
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
              Show {list.total} {list.total === 1 ? 'trip' : 'trips'}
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
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              label="Search trips"
              placeholder="Search by mountain peak, province, or activity..."
              className="mt-8 max-w-xl mx-auto"
              inputClassName="w-full pl-11 pr-11 py-3.5 rounded-full bg-white/10 border border-white/20 text-white placeholder-white/50 text-sm focus:outline-none focus:ring-2 focus:ring-moss transition-colors"
              iconClassName="text-white/70"
            />

            {/* Category Filter Pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={activeCategory === cat}
                  onClick={() => setPickedCategory(cat)}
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
                type="button"
                aria-pressed={difficultyFilter === diff}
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
            <span className="text-xs font-semibold text-muted" aria-live="polite">
              {list.total} Trail{list.total === 1 ? '' : 's'} Found
            </span>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort trips"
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
        {list.total === 0 ? (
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
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset all filters
            </button>
          </div>
        ) : (
          <div>
            {/* The pager brings this into view below the phone's sticky search bar. */}
            <div
              ref={listRef}
              tabIndex={-1}
              aria-busy={list.isStale}
              className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 phone:grid-cols-1 phone:gap-4 scroll-mt-6 phone:scroll-mt-[calc(var(--app-top)+8rem)] focus:outline-none"
            >
              <TripCards trips={list.rows} />
            </div>

            <Pagination
              page={list.page}
              pageSize={list.pageSize}
              total={list.total}
              onPageChange={list.setPage}
              listRef={listRef}
              noun="trips"
              className="mt-6"
            />
          </div>
        )}
      </div>
    </div>
  );
}
