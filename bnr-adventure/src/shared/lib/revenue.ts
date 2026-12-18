// Revenue maths shared by the admin dashboard and reports, so both pages always agree.
import { Booking } from '@/shared/types';

export const isPaid = (b: Booking) => b.status === 'confirmed' || b.status === 'completed';

// `booking.price` is already the booking's full total (price per joiner × joiners),
// set on the server when the booking is made. Never multiply it by the joiner count again.
// A booking without a price returns null so it can be reported as unpriced, not guessed.
export const bookingTotal = (b: Booking): number | null =>
  typeof b.price === 'number' && b.price > 0 ? b.price : null;

export const joinersOf = (b: Booking) => b.participantCount || b.participantNames?.length || 1;

export const madeAt = (b: Booking) => new Date(b.createdAt || b.date);

/** Sum of priced bookings, plus how many had no price and were left out. */
export function sumRevenue(list: Booking[]) {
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
export function monthlyRevenue(bookings: Booking[], monthCount: number, today = new Date()): MonthRevenue[] {
  return Array.from({ length: monthCount }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (monthCount - 1) + i, 1);
    const list = bookings.filter((b) => {
      const c = madeAt(b);
      return isPaid(b) && c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
    });
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      full: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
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
export function monthToDate(bookings: Booking[], today = new Date()) {
  const y = today.getFullYear();
  const m = today.getMonth();
  const day = today.getDate();
  const paid = bookings.filter(isPaid);
  const inWindow = (b: Booking, year: number, month: number) => {
    const c = madeAt(b);
    const last = new Date(year, month + 1, 0).getDate();
    return c.getFullYear() === year && c.getMonth() === month && c.getDate() <= Math.min(day, last);
  };
  const prevMonth = new Date(y, m - 1, 1);
  const current = sumRevenue(paid.filter((b) => inWindow(b, y, m))).total;
  const previous = sumRevenue(paid.filter((b) => inWindow(b, prevMonth.getFullYear(), prevMonth.getMonth()))).total;
  return {
    current,
    previous,
    change: previous > 0 ? Math.round(((current - previous) / previous) * 100) : null,
    dayOfMonth: day,
  };
}
