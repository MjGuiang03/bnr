// When a traveler may review a booking. Shared by the server's review check
// (src/backend/data/prisma/reviews.ts) and kept in step with "past trips" on My Bookings.
import { isTripPast } from './tripDate';

/** A trip is over once staff mark it completed, or once a confirmed trip's day has ended (Philippine time). */
export const tripIsOver = (b: { status: string; date?: string }) =>
  b.status === 'completed' || (b.status === 'confirmed' && isTripPast(b.date));
