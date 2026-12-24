'use client';

import { TableSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { useState, useEffect, useMemo } from 'react';
import { MessageSquareText, RefreshCw, Search, Star } from 'lucide-react';
import { getAllReviews } from '@/frontend/data/client';
import type { Review } from '@/shared/types';
import { friendlyError } from '@/frontend/lib/friendlyError';
import LoadError from '@/frontend/components/admin/LoadError';

// Travelers' Summit Logbook entries. Private: only admins see them (ADR-030).
// Built to answer "which trips need work, and why?": lowest-rated trips first, then the comments.

type RatingFilter = 'all' | 'low' | 'mid' | 'high';
const ratingFilters: { key: RatingFilter; label: string; match: (r: number) => boolean }[] = [
  { key: 'all', label: 'All ratings', match: () => true },
  { key: 'low', label: '1–2 stars', match: (r) => r <= 2 },
  { key: 'mid', label: '3 stars', match: (r) => r === 3 },
  { key: 'high', label: '4–5 stars', match: (r) => r >= 4 },
];

const average = (list: Review[]) => (list.length ? list.reduce((sum, r) => sum + r.rating, 0) / list.length : 0);

function Stars({ rating, size = 'w-3.5 h-3.5' }: { rating: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= rating ? 'text-amber-500 fill-amber-500' : 'text-forest/20'}`} aria-hidden />
      ))}
    </span>
  );
}

const shortDate = (value: string) => {
  const d = new Date(value.length === 10 ? `${value}T00:00:00+08:00` : value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function AdminFeedbackPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [tripFilter, setTripFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setReviews(await getAllReviews());
    } catch (e) {
      console.error(e);
      setLoadError(friendlyError(e, 'We couldn’t load the feedback.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // One row per trip, lowest average first: the trips that most need attention lead.
  const trips = useMemo(() => {
    const byTrip = new Map<string, { id: string; title: string; list: Review[] }>();
    for (const r of reviews) {
      const t = byTrip.get(r.adventureId) ?? { id: r.adventureId, title: r.adventureTitle, list: [] };
      t.list.push(r);
      byTrip.set(r.adventureId, t);
    }
    return Array.from(byTrip.values())
      .map((t) => ({ ...t, avg: average(t.list), low: t.list.filter((r) => r.rating <= 2).length }))
      .sort((a, b) => a.avg - b.avg || b.list.length - a.list.length);
  }, [reviews]);

  const ratingMatch = ratingFilters.find((f) => f.key === ratingFilter)!.match;
  const term = searchTerm.trim().toLowerCase();
  const filtered = reviews.filter(
    (r) =>
      ratingMatch(r.rating) &&
      (tripFilter === 'all' || r.adventureId === tripFilter) &&
      (!term ||
        r.comment.toLowerCase().includes(term) ||
        r.userName.toLowerCase().includes(term) ||
        r.adventureTitle.toLowerCase().includes(term))
  );

  const lowCount = reviews.filter((r) => r.rating <= 2).length;
  const overall = average(reviews);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 phone:px-4 phone:py-3 phone:space-y-4 font-manrope">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="phone:hidden">
          <h1 className="font-display text-2xl font-medium text-forest tracking-tight">Traveler feedback</h1>
          <p className="text-sm text-muted mt-0.5">
            Summit Logbook entries from finished trips. Only admins see these; travelers are told so when they write one.
          </p>
        </div>
        <button
          onClick={loadReviews}
          className="self-start sm:self-auto p-2.5 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-forest transition-colors"
          title="Refresh feedback"
          aria-label="Refresh feedback"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loadError && <LoadError message={loadError} onRetry={loadReviews} retrying={loading} />}

      {/* Summary */}
      {!loading && reviews.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-forest/10 p-4">
            <p className="text-xs font-medium text-muted">Average rating</p>
            <p className="mt-1 flex items-center gap-2">
              <span className="font-display text-2xl font-medium text-forest tabular-nums">{overall.toFixed(1)}</span>
              <Stars rating={Math.round(overall)} size="w-4 h-4" />
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-forest/10 p-4">
            <p className="text-xs font-medium text-muted">Reviews</p>
            <p className="mt-1 font-display text-2xl font-medium text-forest tabular-nums">{reviews.length}</p>
          </div>
          <button
            type="button"
            onClick={() => setRatingFilter(ratingFilter === 'low' ? 'all' : 'low')}
            className={`text-left rounded-2xl border p-4 transition-colors ${
              lowCount ? 'bg-rose-50 border-rose-200 hover:bg-rose-100' : 'bg-white border-forest/10'
            }`}
          >
            <p className={`text-xs font-medium ${lowCount ? 'text-rose-800' : 'text-muted'}`}>Low ratings (1–2 stars)</p>
            <p className={`mt-1 font-display text-2xl font-medium tabular-nums ${lowCount ? 'text-rose-800' : 'text-forest'}`}>
              {lowCount}
            </p>
          </button>
        </div>
      )}

      {/* By trip */}
      {!loading && trips.length > 0 && (
        <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
          <div className="px-5 py-3 border-b border-forest/10">
            <h2 className="font-display text-lg font-medium text-forest">By trip</h2>
            <p className="text-xs text-muted">Lowest average first. Select a trip to read its reviews.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="stack-table w-full text-left text-sm">
              <thead>
                <tr className="bg-sand/70 border-b border-forest/10 text-xs font-medium text-muted">
                  <th className="py-2.5 px-5">Trip</th>
                  <th className="py-2.5 px-5">Average</th>
                  <th className="py-2.5 px-5 text-right">Reviews</th>
                  <th className="py-2.5 px-5 text-right">Low ratings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/5">
                {trips.map((t) => (
                  <tr
                    key={t.id}
                    className={`transition-colors ${tripFilter === t.id ? 'bg-sand/60' : 'hover:bg-sand/30'}`}
                  >
                    <td className="py-2.5 px-5 phone:text-base">
                      <button
                        type="button"
                        onClick={() => setTripFilter(tripFilter === t.id ? 'all' : t.id)}
                        aria-pressed={tripFilter === t.id}
                        className="font-medium text-forest hover:text-clay text-left"
                      >
                        {t.title}
                      </button>
                    </td>
                    <td data-label="Average" className="py-2.5 px-5">
                      <span className="inline-flex items-center gap-2">
                        <span className="tabular-nums font-medium text-forest">{t.avg.toFixed(1)}</span>
                        <Stars rating={Math.round(t.avg)} />
                      </span>
                    </td>
                    <td data-label="Reviews" className="py-2.5 px-5 text-right tabular-nums text-forest">{t.list.length}</td>
                    <td data-label="Low ratings" className={`py-2.5 px-5 text-right tabular-nums ${t.low ? 'text-rose-700 font-medium' : 'text-muted'}`}>
                      {t.low}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 phone:gap-3">
        <div className="chip-row flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-forest/10 w-fit">
          {ratingFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setRatingFilter(f.key)}
              aria-pressed={ratingFilter === f.key}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                ratingFilter === f.key ? 'bg-forest text-white shadow-sm' : 'text-muted hover:text-forest'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full sm:w-auto">
          <select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            aria-label="Filter by trip"
            className="py-2 px-3 rounded-2xl border border-forest/15 bg-white text-xs text-forest focus:outline-none focus:ring-2 focus:ring-forest"
          >
            <option value="all">All trips</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search comments, travelers…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search feedback"
              className="w-full pl-10 pr-4 py-2 rounded-2xl border border-forest/15 bg-white text-xs text-forest placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="bg-white rounded-2xl border border-forest/10 overflow-hidden">
        {loading ? (
          <TableSkeleton label="Loading feedback" columns={['w-24', 'w-40', 'w-28', 'w-64']} />
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <MessageSquareText className="w-10 h-10 text-forest/30 mx-auto mb-3" />
            <h3 className="font-display text-lg font-medium text-forest">
              {reviews.length ? 'No feedback matches these filters' : 'No feedback yet'}
            </h3>
            <p className="text-sm text-muted mt-0.5">
              {reviews.length
                ? 'Try another rating, trip or search.'
                : 'Travelers can write a Summit Logbook entry from My Bookings once their trip is over.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-forest/5">
            {filtered.map((r) => (
              <li key={r.id} className={`px-5 py-4 ${r.rating <= 2 ? 'bg-rose-50/60' : ''}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars rating={r.rating} />
                  <span className="font-medium text-forest">{r.adventureTitle}</span>
                  <span className="text-xs text-muted">Trip on {shortDate(r.summitDate)}</span>
                </div>
                <p className="mt-2 text-sm text-forest/85 whitespace-pre-line break-words">{r.comment}</p>
                <p className="mt-2 text-xs text-muted">
                  {r.userName} · written {shortDate(r.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
