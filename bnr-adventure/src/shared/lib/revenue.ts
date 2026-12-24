// Revenue maths shared by the admin dashboard and reports, so both pages always agree.
// Both are worked out on the server (src/backend/data/prisma/reports.ts). Months and days are
// calendar days in the Philippines, whatever the time zone of the server or the viewer.
import { Booking } from '@/shared/types';
import { phParts } from '@/shared/lib/tripDate';

export const isPaid = (b: Pick<Booking, 'status'>) => b.status === 'confirmed' || b.status === 'completed';

// `booking.price` is already the booking's full total (price per joiner × joiners),
// set on the server when the booking is made. Never multiply it by the joiner count again.
// A booking without a price returns null so it can be reported as unpriced, not guessed.
export const bookingTotal = (b: Pick<Booking, 'price'>): number | null =>
  typeof b.price === 'number' && b.price > 0 ? b.price : null;

export const joinersOf = (b: Pick<Booking, 'participantCount'> & { participantNames?: string[] }) =>
  b.participantCount || b.participantNames?.length || 1;

export const madeAt = (b: Pick<Booking, 'createdAt' | 'date'>) => new Date(b.createdAt || b.date);

/** The booking fields the revenue helpers read. */
export type RevenueRow = Pick<Booking, 'status' | 'price' | 'createdAt' | 'date'>;

/** Sum of priced bookings, plus how many had no price and were left out. */
export function sumRevenue(list: Pick<Booking, 'price'>[]) {
  let total = 0;
  let unpriced = 0;
  for (const b of list) {
    const t = bookingTotal(b);
    if (t === null) unpriced++;
    else total += t;
  }
  return { total, unpriced };
}

export const peso = (n: number) => `₱${Math.round(n).toLocaleString()}`;

/** Short peso for axis ticks: ₱800, ₱12k, ₱1.5M. */
export function pesoShort(n: number) {
  if (n >= 1_000_000) return `₱${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₱${+(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return `₱${Math.round(n)}`;
}

/** Round axis: a top value and evenly spaced ticks on 1 / 2 / 2.5 / 5 × 10ⁿ steps. */
export function niceScale(max: number, steps = 3) {
  if (max <= 0) return { top: 1, ticks: [0] };
  const raw = max / steps;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  return { top, ticks };
}

export interface MonthRevenue {
  key: string;
  label: string;
  full: string;
  revenue: number;
  count: number;
  current: boolean;
}

/** Paid revenue per calendar month, by when the booking was made, ending with this month. */
export function monthlyRevenue(bookings: RevenueRow[], monthCount: number, today = new Date()): MonthRevenue[] {
  const now = phParts(today);
  const paid = bookings.filter(isPaid).map((b) => ({ b, made: phParts(madeAt(b)) }));
  return Array.from({ length: monthCount }, (_, i) => {
    // The 1st of the month at midnight UTC: only its year, month and name are read.
    const d = new Date(Date.UTC(now.year, now.month - (monthCount - 1) + i, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth();
    const list = paid.filter(({ made }) => made.year === year && made.month === month).map(({ b }) => b);
    return {
      key: `${year}-${month}`,
      label: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      full: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      revenue: sumRevenue(list).total,
      count: list.length,
      current: i === monthCount - 1,
    };
  });
}

/**
 * This month so far against the same days of last month (1st to today's date),
 * so an early-month figure isn't compared with a whole month.
 */
export function monthToDate(bookings: RevenueRow[], today = new Date()) {
  const { year: y, month: m, day } = phParts(today);
  const paid = bookings.filter(isPaid);
  const inWindow = (b: RevenueRow, year: number, month: number) => {
    const c = phParts(madeAt(b));
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return c.year === year && c.month === month && c.day <= Math.min(day, last);
  };
  const prevMonth = new Date(Date.UTC(y, m - 1, 1));
  const current = sumRevenue(paid.filter((b) => inWindow(b, y, m))).total;
  const previous = sumRevenue(paid.filter((b) => inWindow(b, prevMonth.getUTCFullYear(), prevMonth.getUTCMonth()))).total;
  return {
    current,
    previous,
    change: previous > 0 ? Math.round(((current - previous) / previous) * 100) : null,
    dayOfMonth: day,
  };
}
