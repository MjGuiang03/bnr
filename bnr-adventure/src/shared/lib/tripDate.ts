// Trip dates are calendar days in the Philippines (Booking.date is YYYY-MM-DD).
// Compare them as strings against today's date in Manila, never through new Date(date),
// which reads YYYY-MM-DD as midnight UTC and shifts the day for viewers outside UTC+8.

const PH_OFFSET_MS = 8 * 3600_000;

/** Today's date in the Philippines, as YYYY-MM-DD. */
export const todayPH = (now = new Date()) => new Date(now.getTime() + PH_OFFSET_MS).toISOString().slice(0, 10);

/** The YYYY-MM-DD part of a trip date (older records may hold a full ISO timestamp). */
export const tripDay = (date: string) => date.slice(0, 10);

/** The YYYY-MM-DD date `days` after `day` (a negative number goes back). */
export const addDays = (day: string, days: number) =>
  new Date(Date.parse(`${tripDay(day)}T00:00:00Z`) + days * 86400_000).toISOString().slice(0, 10);

/** Whole days from `from` to `to` (both YYYY-MM-DD): 0 on the same day, 1 for the next day. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${tripDay(to)}T00:00:00Z`) - Date.parse(`${tripDay(from)}T00:00:00Z`)) / 86400_000);

/** Year, month (0–11) and day of the month of a moment, in the Philippines (UTC+8, no daylight saving). */
export function phParts(at: Date) {
  const p = new Date(at.getTime() + PH_OFFSET_MS);
  return { year: p.getUTCFullYear(), month: p.getUTCMonth(), day: p.getUTCDate() };
}

/** The moment a Philippine calendar day starts (midnight in Manila). Month and day may overflow, as in Date.UTC. */
export const phDayStart = (year: number, month: number, day: number) => new Date(Date.UTC(year, month, day) - PH_OFFSET_MS);

/** True on the trip's departure day, Philippine time. */
export const isTripToday = (date: string | undefined, now = new Date()) => !!date && tripDay(date) === todayPH(now);

/** True once the trip's departure day has ended, Philippine time. */
export const isTripPast = (date: string | undefined, now = new Date()) => !!date && tripDay(date) < todayPH(now);

/** First pickup by time ("4:00 AM" before "4:45 AM"); points without a time keep their order after timed ones. */
export function sortPickups<T extends { time?: string }>(points: T[]): T[] {
  const minutes = (t?: string) => {
    const m = t?.trim().match(/^(\d{1,2}):(\d{2})\s*([AP]M)?$/i);
    if (!m) return Infinity;
    let h = Number(m[1]) % 12;
    if (m[3]?.toUpperCase() === 'PM') h += 12;
    else if (!m[3]) h = Number(m[1]); // 24-hour time
    return h * 60 + Number(m[2]);
  };
  return points
    .map((p, i) => ({ p, i, t: minutes(p.time) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map(({ p }) => p);
}
