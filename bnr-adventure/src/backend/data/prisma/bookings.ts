// Bookings, Stats, Check-in
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/backend/db/prisma';
import type { Booking } from '@/shared/types';
import { out, outAll, batchStatus } from './shared';
import { holdsSeats } from '@/shared/lib/seats';

/**
 * Price and capacity are decided here, never by the browser.
 * A booking starts as pending/unpaid and is confirmed when its payment is verified.
 * It takes seats on its departure only once it is paid for (holdsSeats in src/shared/lib/seats.ts, ADR-029).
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
        // An unpaid booking takes no seats (ADR-029): they are taken when the payment receipt is sent.
        // Here only check that the departure has room right now.
        const batch = await tx.departureBatch.findUnique({ where: { id: batchId } });
        if (!batch || batch.adventureId !== adventureId) throw new Error('That departure no longer exists.');
        if (batch.status === 'cancelled' || batch.status === 'completed') throw new Error('That departure is closed.');
        const left = Math.max(0, batch.maxCapacity - batch.bookedSlots);
        if (count > left) {
          throw new Error(left ? `Only ${left} slot${left === 1 ? '' : 's'} left on this departure.` : 'This departure is sold out.');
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

type Tx = Prisma.TransactionClient;

/** The booking fields that decide whether, and how many, seats it takes. */
type SeatState = { batchId: string | null; participantCount: number; status: string; paymentStatus?: string | null };

/** Who is taking the seats, which decides the message when too few are left. */
export type SeatReason = 'pay' | 'verify' | 'confirm' | 'reactivate';

const seats = (n: number) => `${n} seat${n === 1 ? '' : 's'}`;

function notEnoughSeats(
  reason: SeatReason,
  need: number,
  batch: { status: string; maxCapacity: number; bookedSlots: number } | null
): Error {
  const left = batch ? Math.max(0, batch.maxCapacity - batch.bookedSlots) : 0;
  if (reason === 'pay') {
    // The traveler may have sent the money already, so always say what to do next.
    const contact = 'If you already sent the money, contact support.';
    if (!batch) return new Error(`That departure no longer exists. ${contact}`);
    if (batch.status === 'cancelled' || batch.status === 'completed') return new Error(`That departure is closed. ${contact}`);
    if (!left) return new Error(`This departure filled up: other joiners paid for the last seats first. ${contact}`);
    return new Error(`Only ${seats(left)} left on this departure, but this booking is for ${need}. ${contact}`);
  }
  if (reason === 'reactivate') {
    if (!batch) return new Error('That departure no longer exists, so this cancelled booking can’t be reactivated.');
    if (batch.status === 'cancelled') return new Error('That departure is cancelled, so this booking can’t be reactivated.');
    return new Error(
      `This cancelled booking needs ${seats(need)} to be reactivated, but ` +
        (left ? `only ${left} ${left === 1 ? 'is' : 'are'} left on the departure.` : 'the departure is sold out.')
    );
  }
  const action = reason === 'verify' ? 'approve this payment' : 'confirm this booking';
  if (!batch) return new Error(`That departure no longer exists, so you can’t ${action}.`);
  if (batch.status === 'cancelled') return new Error(`That departure is cancelled, so you can’t ${action}.`);
  return new Error(
    `This booking needs ${seats(need)}, but ` +
      (left ? `only ${left} ${left === 1 ? 'is' : 'are'} left on the departure.` : 'the departure is full.') +
      ` Add seats to the departure before you ${action.split(' ')[0]} it.`
  );
}

/** Keeps the departure's open / almost full / sold out label in step with its seat count. */
async function relabelBatch(tx: Tx, id: string, batch: { bookedSlots: number; maxCapacity: number; status: string }) {
  const next = batchStatus(batch.bookedSlots, batch.maxCapacity, batch.status);
  if (next !== batch.status) await tx.departureBatch.update({ where: { id }, data: { status: next } });
}

/** Checks and takes the seats in one statement, so two bookings paying at once cannot overbook. */
async function takeSeats(tx: Tx, b: SeatState, reason: SeatReason): Promise<void> {
  if (!b.batchId) return;
  // A traveler can't pay for a finished trip; staff may still fix its records.
  const open = reason === 'pay' ? Prisma.sql`"status" NOT IN ('cancelled', 'completed')` : Prisma.sql`"status" <> 'cancelled'`;
  const claimed = await tx.$queryRaw<{ bookedSlots: number; maxCapacity: number; status: string }[]>`
    UPDATE "DepartureBatch"
    SET "bookedSlots" = "bookedSlots" + ${b.participantCount}, "updatedAt" = now()
    WHERE "id" = ${b.batchId}
      AND ${open}
      AND "bookedSlots" + ${b.participantCount} <= "maxCapacity"
    RETURNING "bookedSlots", "maxCapacity", "status"`;
  if (!claimed.length) {
    throw notEnoughSeats(reason, b.participantCount, await tx.departureBatch.findUnique({ where: { id: b.batchId } }));
  }
  await relabelBatch(tx, b.batchId, claimed[0]);
}

async function releaseSeats(tx: Tx, b: SeatState): Promise<void> {
  if (!b.batchId) return;
  const freed = await tx.$queryRaw<{ bookedSlots: number; maxCapacity: number; status: string }[]>`
    UPDATE "DepartureBatch"
    SET "bookedSlots" = GREATEST(0, "bookedSlots" - ${b.participantCount}), "updatedAt" = now()
    WHERE "id" = ${b.batchId}
    RETURNING "bookedSlots", "maxCapacity", "status"`;
  if (freed.length) await relabelBatch(tx, b.batchId, freed[0]);
}

/**
 * Locks the booking row until the transaction ends and returns it, so two changes to one booking
 * (two receipts, a cancel during a review) run one after the other and move its seats once.
 */
export async function lockBooking(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT 1 FROM "Booking" WHERE "id" = ${id} FOR UPDATE`;
  return tx.booking.findUnique({ where: { id } });
}

/**
 * Saves a status or payment change and moves the booking's seats with it: they are taken when the
 * booking starts to hold seats and given back when it stops (holdsSeats). Too few seats left throws,
 * which rolls back the caller's transaction. Pass the row returned by lockBooking.
 */
export async function changeBooking(
  tx: Tx,
  before: SeatState & { id: string },
  data: { status?: string; paymentStatus?: string },
  reason: SeatReason
): Promise<void> {
  const after = { ...before, ...data };
  const had = holdsSeats(before);
  const has = holdsSeats(after);
  if (!had && has) await takeSeats(tx, after, reason);
  else if (had && !has) await releaseSeats(tx, before);
  await tx.booking.update({ where: { id: before.id }, data });
}

export async function updateBookingStatus(
  bookingId: string,
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled'
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const b = await lockBooking(tx, bookingId);
    if (!b) return false;
    if (b.status === status) return true;
    // Cancelling gives back any seats; reactivating or confirming a booking takes them if it is paid for
    // or staff confirm it, and fails when the departure has too few left.
    await changeBooking(tx, b, { status }, b.status === 'cancelled' ? 'reactivate' : 'confirm');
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
