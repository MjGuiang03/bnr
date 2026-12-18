// Bookings, Stats, Check-in
import { prisma } from '@/backend/db/prisma';
import type { Booking, DepartureBatch } from '@/shared/types';
import { out, outAll, batchStatus } from './shared';

/**
 * Price and capacity are decided here, never by the browser.
 * A booking starts as pending/unpaid and is confirmed when its payment is verified.
 */
export const isUniqueViolation = (err: any) => err?.code === 'P2002';

/** The earlier booking made with this idempotency key, if it belongs to this user. */
async function bookingForKey(userId: string, key: string): Promise<Booking | null> {
  const existing = await prisma.booking.findUnique({ where: { idempotencyKey: key } });
  if (!existing) return null;
  if (existing.userId !== userId) throw new Error('This booking request was already used. Refresh the page and try again.');
  return out<Booking>(existing);
}

export async function createBooking(
  userId: string,
  adventureId: string,
  _adventureTitle: string,
  participantNames: string[],
  date: string,
  _price?: number,
  batchId?: string,
  idempotencyKey?: string
): Promise<Booking> {
  const names = participantNames.map((n) => n.trim()).filter(Boolean);
  const count = Math.max(1, names.length);

  // A repeated submit (double click, network retry) returns the first booking instead of taking more seats.
  if (idempotencyKey) {
    const earlier = await bookingForKey(userId, idempotencyKey);
    if (earlier) return earlier;
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const adv = await tx.adventure.findUnique({ where: { id: adventureId } });
      if (!adv || !adv.active) throw new Error('This adventure is no longer available.');

      let unitPrice = adv.price;
      let departure = date;
      if (batchId) {
        // Check and take the seats in one statement, so two people booking at once cannot overbook.
        const claimed = await tx.$queryRaw<
          { bookedSlots: number; maxCapacity: number; status: string; price: number; departureDate: string }[]
        >`
          UPDATE "DepartureBatch"
          SET "bookedSlots" = "bookedSlots" + ${count}, "updatedAt" = now()
          WHERE "id" = ${batchId}
            AND "adventureId" = ${adventureId}
            AND "status" NOT IN ('cancelled', 'completed')
            AND "bookedSlots" + ${count} <= "maxCapacity"
          RETURNING "bookedSlots", "maxCapacity", "status", "price", "departureDate"`;

        if (!claimed.length) {
          const batch = await tx.departureBatch.findUnique({ where: { id: batchId } });
          if (!batch || batch.adventureId !== adventureId) throw new Error('That departure no longer exists.');
          if (batch.status === 'cancelled' || batch.status === 'completed') throw new Error('That departure is closed.');
          const left = Math.max(0, batch.maxCapacity - batch.bookedSlots);
          throw new Error(left ? `Only ${left} slot${left === 1 ? '' : 's'} left on this departure.` : 'This departure is sold out.');
        }

        const batch = claimed[0];
        const status = batchStatus(batch.bookedSlots, batch.maxCapacity, batch.status);
        if (status !== batch.status) {
          await tx.departureBatch.update({ where: { id: batchId }, data: { status } });
        }
        unitPrice = batch.price || adv.price;
        departure = batch.departureDate;
      }

      const row = await tx.booking.create({
        data: {
          userId,
          adventureId,
          adventureTitle: adv.title,
          participantNames: names.length ? names : ['Lead joiner'],
          participantCount: count,
          price: unitPrice * count,
          date: departure,
          batchId: batchId || null,
          status: 'pending',
          paymentStatus: 'unpaid',
          idempotencyKey: idempotencyKey || null,
        },
      });
      return out<Booking>(row);
    });
  } catch (err) {
    // Two identical submits raced: the other one won and this transaction rolled back (no seats taken).
    if (idempotencyKey && isUniqueViolation(err)) {
      const earlier = await bookingForKey(userId, idempotencyKey);
      if (earlier) return earlier;
    }
    throw err;
  }
}

export async function getBookingById(bookingId: string): Promise<Booking | null> {
  return out<Booking>(await prisma.booking.findUnique({ where: { id: bookingId } }));
}

export async function getAllBookings(): Promise<Booking[]> {
  return outAll<Booking>(await prisma.booking.findMany({ orderBy: { createdAt: 'desc' } }));
}

export async function getBookingsByUser(userId: string): Promise<Booking[]> {
  return outAll<Booking>(await prisma.booking.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }));
}

export async function updateBookingStatus(
  bookingId: string,
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled'
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!b) return false;

    if (status !== 'cancelled') {
      await tx.booking.update({ where: { id: bookingId }, data: { status } });
      return true;
    }

    // Claim the cancel first, so two cancel requests at once free the seats only once.
    const claimed = await tx.booking.updateMany({
      where: { id: bookingId, status: { not: 'cancelled' } },
      data: { status: 'cancelled' },
    });
    if (claimed.count === 1 && b.batchId) {
      // Cancelling frees the seats on the departure.
      const freed = await tx.$queryRaw<{ bookedSlots: number; maxCapacity: number; status: string }[]>`
        UPDATE "DepartureBatch"
        SET "bookedSlots" = GREATEST(0, "bookedSlots" - ${b.participantCount}), "updatedAt" = now()
        WHERE "id" = ${b.batchId}
        RETURNING "bookedSlots", "maxCapacity", "status"`;
      if (freed.length) {
        const batch = freed[0];
        const next = batchStatus(batch.bookedSlots, batch.maxCapacity, batch.status);
        if (next !== batch.status) await tx.departureBatch.update({ where: { id: b.batchId }, data: { status: next } });
      }
    }
    return true;
  });
}

export async function getUserStats(userId: string) {
  const bookings = await getBookingsByUser(userId);
  return {
    totalBookings: bookings.length,
    completedTrips: bookings.filter((b) => b.status === 'completed').length,
  };
}

export async function toggleBookingCheckIn(bookingId: string, checkedIn: boolean): Promise<boolean> {
  return (await prisma.booking.updateMany({ where: { id: bookingId }, data: { checkedIn } })).count > 0;
}
