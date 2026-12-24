'use client';

// The only pager in the app (ADR-034). The same props work for lists paged in the browser and lists
// paged on the server: page (from 1), pageSize, total and onPageChange.
//
// Wide screens: "Showing 26–50 of 312" and round page buttons, with gaps as "…" (1 … 4 5 6 … 20).
// Phones: "‹ Page 2 of 13 ›" with 44 px buttons. Hidden when everything fits on one page.
import type { RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { prefersReducedMotion } from '@/frontend/hooks/usePhone';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** The list's top. A page change scrolls it into view and moves focus to it (give it tabIndex={-1}). */
  listRef?: RefObject<HTMLElement | null>;
  /** What the rows are, for the range label: "Showing 1–25 of 80 bookings". */
  noun?: string;
  className?: string;
}

/** Page numbers to show: first, last, and the current page with one on each side. null is a gap. */
export function pageItems(page: number, pageCount: number): (number | null)[] {
  const keep = new Set([1, pageCount, page - 1, page, page + 1]);
  const items: (number | null)[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (keep.has(p)) items.push(p);
    else if (items[items.length - 1] !== null) items.push(null);
  }
  return items;
}

const roundBtn =
  'grid place-items-center rounded-full bg-white border border-forest/15 text-forest shadow-sm transition-colors hover:bg-forest/5 disabled:opacity-30 disabled:hover:bg-white';

export default function Pagination({ page, pageSize, total, onPageChange, listRef, noun, className = '' }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const current = Math.min(Math.max(1, page), pageCount);
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);

  const go = (next: number) => {
    if (next < 1 || next > pageCount || next === current) return;
    onPageChange(next);
    const el = listRef?.current;
    if (!el) return;
    // After the new rows render: bring the list's top into view and put focus there for keyboard users.
    requestAnimationFrame(() => {
      el.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
    });
  };

  return (
    <nav aria-label="Pagination" className={`flex items-center justify-between gap-4 pt-4 ${className}`}>
      <p className="text-sm text-muted tabular-nums phone:hidden">
        {/* A fixed locale, so the server-rendered label matches the browser's. */}
        Showing {from.toLocaleString('en-PH')}–{to.toLocaleString('en-PH')} of {total.toLocaleString('en-PH')}
        {noun ? ` ${noun}` : ''}
      </p>

      {/* Wide screens: numbered pages */}
      <div className="flex items-center gap-2 phone:hidden">
        <button type="button" onClick={() => go(current - 1)} disabled={current === 1} className={`${roundBtn} h-9 w-9`} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <ul className="flex items-center gap-1">
          {pageItems(current, pageCount).map((p, i) =>
            p === null ? (
              <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-xs text-muted">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => go(p)}
                  aria-current={p === current ? 'page' : undefined}
                  aria-label={`Page ${p}`}
                  className={`h-8 min-w-8 rounded-full px-2 text-xs font-semibold tabular-nums transition-colors ${
                    p === current
                      ? 'bg-forest text-white shadow-sm'
                      : 'bg-white border border-forest/15 text-forest hover:bg-forest/5'
                  }`}
                >
                  {p}
                </button>
              </li>
            )
          )}
        </ul>
        <button type="button" onClick={() => go(current + 1)} disabled={current === pageCount} className={`${roundBtn} h-9 w-9`} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Phones: compact */}
      <div className="hidden w-full items-center justify-between gap-3 phone:flex">
        <button type="button" onClick={() => go(current - 1)} disabled={current === 1} className={`${roundBtn} h-11 w-11`} aria-label="Previous page">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="text-sm font-medium text-forest tabular-nums" aria-current="page">
          Page {current} of {pageCount}
        </p>
        <button type="button" onClick={() => go(current + 1)} disabled={current === pageCount} className={`${roundBtn} h-11 w-11`} aria-label="Next page">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </nav>
  );
}
