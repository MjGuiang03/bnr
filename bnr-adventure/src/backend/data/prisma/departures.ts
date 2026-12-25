// Departure batches
import { prisma } from '@/backend/db/prisma';
import type { DepartureBatch, DepartureManifest, ManifestBooking } from '@/shared/types';
import { out, outAll, pick, BATCH_FIELDS, batchStatus } from './shared';
import { hasBookingsMessage, isForeignKeyViolation } from './adventures';

export async function getAllDepartureBatches(): Promise<DepartureBatch[]> {
  // Departures of a soft-deleted trip (ADR-024) are left out, as they were when the trip row was removed.
  return outAll<DepartureBatch>(
    await prisma.departureBatch.findMany({ where: { adventure: { deletedAt: null } }, orderBy: { departureDate: 'asc' } })
  );
}

export async function getDepartureBatchById(id: string): Promise<DepartureBatch | null> {
  return out<DepartureBatch>(await prisma.departureBatch.findUnique({ where: { id } }));
}

export async function getDepartureBatchesByAdventure(adventureId: string): Promise<DepartureBatch[]> {
  return outAll<DepartureBatch>(
    await prisma.departureBatch.findMany({ where: { adventureId }, orderBy: { departureDate: 'asc' } })
  );
}

export async function createDepartureBatch(
  batchData: Omit<DepartureBatch, 'id' | 'bookedSlots' | 'createdAt' | 'updatedAt'>
): Promise<DepartureBatch> {
  const data: any = pick<DepartureBatch>(batchData, BATCH_FIELDS);
  delete data.bookedSlots;
  return out<DepartureBatch>(await prisma.departureBatch.create({ data: { ...data, bookedSlots: 0 } }));
}

export async function updateDepartureBatch(id: string, updates: Partial<DepartureBatch>): Promise<DepartureBatch | null> {
  const data: any = pick<DepartureBatch>(updates, BATCH_FIELDS);
  delete data.bookedSlots; // seat counts only change through bookings
  if (data.maxCapacity !== undefined) {
    // Seats can't go below what is already booked; the status follows the new capacity.
    const current = await prisma.departureBatch.findUnique({ where: { id }, select: { bookedSlots: true, status: true } });
    if (!current) return null;
    if (data.maxCapacity < current.bookedSlots) {
      throw new Error(`This departure already has ${current.bookedSlots} seats booked. Set at least ${current.bookedSlots} seats.`);
    }
    if (data.status === undefined) data.status = batchStatus(current.bookedSlots, data.maxCapacity, current.status);
  }
  try {
    const row = await prisma.$transaction(async (tx) => {
      const updated = await tx.departureBatch.update({ where: { id }, data });
      // Bookings keep a copy of the departure date. Keep it in step so pages and reminders use the new date.
      if (data.departureDate) await tx.booking.updateMany({ where: { batchId: id }, data: { date: data.departureDate } });
      return updated;
    });
    return out<DepartureBatch>(row);
  } catch {
    return null;
  }
}

export async function deleteDepartureBatch(id: string): Promise<boolean> {
  const bookings = await prisma.booking.count({ where: { batchId: id } });
  if (bookings) throw new Error(hasBookingsMessage(bookings, 'departure'));
  try {
    return (await prisma.departureBatch.deleteMany({ where: { id } })).count > 0;
  } catch (err) {
    if (isForeignKeyViolation(err)) throw new Error(hasBookingsMessage(1, 'departure'));
    throw err;
  }
}

/**
 * The joiner list of one departure: its bookings that are not cancelled, newest first, with the
 * waiver fields the list shows. Old bookings saved without a departure count for every departure
 * of their trip, as on the old page.
 */
export async function getDepartureManifest(batchId: string): Promise<DepartureManifest> {
  const batch = await prisma.departureBatch.findUnique({ where: { id: batchId }, select: { adventureId: true } });
  if (!batch) return { bookings: [] };
  const rows = await prisma.booking.findMany({
    where: { status: { not: 'cancelled' }, OR: [{ batchId }, { batchId: null, adventureId: batch.adventureId }] },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      participantNames: true,
      checkedIn: true,
      waiver: { select: { emergencyContactName: true, emergencyContactPhone: true, relationship: true, medicalConditions: true } },
    },
  });
  return {
    bookings: rows.map(({ waiver, ...b }) => ({ ...out<Omit<ManifestBooking, 'waiver'>>(b), waiver: waiver ? out<ManifestBooking['waiver'] & object>(waiver) : null })),
  };
}
