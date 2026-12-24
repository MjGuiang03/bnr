// /my-bookings and /profile in one read (src/app/(member)/(shell)/).
import { prisma } from '@/backend/db/prisma';
import type { BookedTrip, DepartureSeats, MyBookingsView, Review } from '@/shared/types';
import { holdsSeats } from '@/shared/lib/seats';
import { out, outAll } from './shared';
import { getBookingsByUser } from './bookings';

/**
 * The traveler's bookings and reviews, the trips they booked (photo and place), and the seats of the
 * departures their unpaid bookings are on, so the page can tell when one filled up (ADR-029).
 * Four queries, run together.
 */
export async function getMyBookingsView(userId: string): Promise<MyBookingsView> {
  const [bookings, reviews, trips, departures] = await Promise.all([
    getBookingsByUser(userId),
    prisma.review.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.adventure.findMany({
      where: { bookings: { some: { userId } } },
      select: { id: true, imageUrl: true, location: true },
    }),
    prisma.departureBatch.findMany({
      where: { bookings: { some: { userId, status: { not: 'cancelled' } } } },
      select: { id: true, maxCapacity: true, bookedSlots: true, status: true },
    }),
  ]);
  // Only the departures of bookings that hold no seats yet are needed.
  const unpaidOn = new Set(
    bookings.filter((b) => b.batchId && b.status !== 'cancelled' && !holdsSeats(b)).map((b) => b.batchId)
  );
  return {
    bookings,
    reviews: outAll<Review>(reviews),
    trips: trips.map((t) => out<BookedTrip>(t)),
    departures: departures.filter((d) => unpaidOn.has(d.id)).map((d) => out<DepartureSeats>(d)),
  };
}
