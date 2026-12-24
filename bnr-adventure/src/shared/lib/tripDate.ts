// Trip dates are calendar days in the Philippines (Booking.date is YYYY-MM-DD).
// Compare them as strings against today's date in Manila, never through new Date(date),
// which reads YYYY-MM-DD as midnight UTC and shifts the day for viewers outside UTC+8.

const PH_OFFSET_MS = 8 * 3600_000;

/** Today's date in the Philippines, as YYYY-MM-DD. */
export const todayPH = (now = new Date()) => new Date(now.getTime() + PH_OFFSET_MS).toISOString().slice(0, 10);

/** The YYYY-MM-DD part of a trip date (older records may hold a full ISO timestamp). */
export const tripDay = (date: string) => date.slice(0, 10);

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
