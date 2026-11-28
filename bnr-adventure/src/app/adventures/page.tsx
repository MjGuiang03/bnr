'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdventureCard from '@/components/AdventureCard';
import { getAllAdventures } from '@/lib/db';
import {
  Mountain,
  ArrowLeft,
  Sparkles,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Compass
} from 'lucide-react';
import { Adventure } from '@/types';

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
    getAllAdventures(true)
      .then((data) => {
        setAdventures(data);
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
  const paginatedItems = filteredAndSorted.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveCategory('All');
    setDifficultyFilter('All');
    setSortBy('featured');
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#f4f0e6] text-[#1b241e] font-manrope">
      {/* Top Banner */}
      <div className="bg-gradient-to-b from-[#183a2b] to-[#10271c] text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#d7dfc8]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto">
          {/* Navigation link back */}
          <div className="mb-6">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d7dfc8]/80 hover:text-[#d7dfc8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Explorer Home
            </Link>
          </div>

          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#d7dfc8] mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#d7dfc8]" />
              Curated Open Trails
            </div>
            <h1 className="font-display font-medium text-4xl sm:text-6xl text-white tracking-tight leading-[1.05]">
              All Expeditions
            </h1>
            <p className="text-sm sm:text-base text-white/70 mt-3 leading-relaxed">
              Find your next journey across the archipelago — summit ascents, subterranean caving, coastal conservation, and sacred ridge walks.
            </p>

            {/* Live Search Input */}
            <div className="mt-8 max-w-xl mx-auto relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/50" />
              <input
                type="text"
                placeholder="Search by mountain peak, province, or activity..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 rounded-full bg-white/10 border border-white/20 text-white placeholder-white/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#d7dfc8] backdrop-blur-md transition-all"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                    activeCategory === cat
                      ? 'bg-[#d7dfc8] text-[#183a2b] shadow-md scale-105'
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Secondary Controls Bar: Difficulty + Sort + Count */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-[#183a2b]/10 shadow-sm">
          {/* Difficulty Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#667068] flex items-center gap-1 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#183a2b]" /> Grade:
            </span>
            {['All', 'Easy', 'Moderate', 'Hard'].map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all shrink-0 ${
                  difficultyFilter === diff
                    ? 'bg-[#183a2b] text-white shadow-sm'
                    : 'bg-[#f4f0e6] text-[#183a2b]/80 hover:bg-[#183a2b]/10'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          {/* Sort Dropdown & Count */}
          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <span className="text-xs font-bold text-[#667068]">
              {filteredAndSorted.length} Trail{filteredAndSorted.length === 1 ? '' : 's'} Found
            </span>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667068]">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#183a2b]/15 bg-[#f4f0e6]/60 text-xs font-bold text-[#183a2b] focus:outline-none"
              >
                <option value="featured">Featured First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="duration">Duration</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Catalog Grid */}
        {loading ? (
          <div className="text-center py-24">
            <Mountain className="w-10 h-10 text-[#183a2b] mx-auto mb-3 animate-pulse" />
            <p className="text-sm font-semibold text-[#183a2b]">Loading available expeditions...</p>
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-[#183a2b]/10 p-8 max-w-md mx-auto shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#183a2b]/10 text-[#183a2b] flex items-center justify-center mx-auto mb-4">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold text-[#183a2b] mb-1">
              No matching expeditions
            </h3>
            <p className="text-xs text-[#667068] mb-5">
              No trails matched your search or filters. Try adjusting your keywords or category selection.
            </p>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#204937] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedItems.map((adventure) => (
                <AdventureCard key={adventure.id} adventure={adventure} />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-2.5 rounded-full bg-white border border-[#183a2b]/15 text-[#183a2b] disabled:opacity-30 hover:bg-[#183a2b]/5 transition-colors shadow-sm"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 px-3">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${
                        currentPage === pageNum
                          ? 'bg-[#183a2b] text-white shadow-sm'
                          : 'bg-white border border-[#183a2b]/15 text-[#183a2b] hover:bg-[#183a2b]/5'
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
                  className="p-2.5 rounded-full bg-white border border-[#183a2b]/15 text-[#183a2b] disabled:opacity-30 hover:bg-[#183a2b]/5 transition-colors shadow-sm"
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
