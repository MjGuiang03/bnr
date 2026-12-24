// Adventures
import { prisma } from '@/backend/db/prisma';
import type { Adventure, AdventureAdminView, AdventureOption, DepartureBatch, TripBookingRow } from '@/shared/types';
import { out, outAll, pick, ADVENTURE_FIELDS } from './shared';

export async function getAllAdventures(activeOnly: boolean = true): Promise<Adventure[]> {
  const rows = await prisma.adventure.findMany({
    // Soft-deleted trips (ADR-024) are hidden from every list, also from admins.
    where: activeOnly ? { active: true, deletedAt: null } : { deletedAt: null },
    orderBy: { createdAt: 'asc' },
  });
  return outAll<Adventure>(rows);
}

/** Trip pickers: id and title of the same trips as getAllAdventures(false), in the same order. */
export async function getAdventureOptions(): Promise<AdventureOption[]> {
  return prisma.adventure.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, title: true },
  });
}

/** Also returns soft-deleted trips, so old bookings can still show their trip details. */
export async function getAdventureById(id: string): Promise<Adventure | null> {
  return out<Adventure>(await prisma.adventure.findUnique({ where: { id } }));
}

/** /admin/adventures/[id] in one read: the trip, its departures and its bookings that are not cancelled, with each booker's contact. */
export async function getAdventureAdminView(id: string): Promise<AdventureAdminView> {
  const [adventure, departures, bookings] = await Promise.all([
    prisma.adventure.findUnique({ where: { id } }),
    prisma.departureBatch.findMany({ where: { adventureId: id }, orderBy: { departureDate: 'asc' } }),
    prisma.booking.findMany({
      where: { adventureId: id, status: { not: 'cancelled' } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        batchId: true,
        status: true,
        paymentStatus: true,
        participantCount: true,
        participantNames: true,
        waiverSigned: true,
        checkedIn: true,
        user: { select: { name: true, email: true, phone: true, emergencyContact: true } },
      },
    }),
  ]);
  return {
    adventure: out<Adventure>(adventure),
    departures: outAll<DepartureBatch>(departures),
    bookings: bookings.map(({ user, ...b }) => ({ ...out<Omit<TripBookingRow, 'joiner'>>(b), joiner: user ? out<TripBookingRow['joiner'] & object>(user) : null })),
  };
}

export async function createAdventure(
  adventure: Omit<Adventure, 'id' | 'createdAt' | 'updatedAt'> | Adventure,
  userId: string
): Promise<Adventure> {
  const data: any = pick<Adventure>(adventure, ADVENTURE_FIELDS);
  const row = await prisma.adventure.create({ data: { ...data, coordinatorId: data.coordinatorId || userId } });
  return out<Adventure>(row);
}

export async function updateAdventure(id: string, updates: Partial<Adventure>): Promise<Adventure | null> {
  try {
    // A soft-deleted trip cannot be edited (or turned back on); the update finds no row and returns null.
    const row = await prisma.adventure.update({ where: { id, deletedAt: null }, data: pick<Adventure>(updates, ADVENTURE_FIELDS) as any });
    return out<Adventure>(row);
  } catch {
    return null;
  }
}

/** Bookings hold payment records, so anything with bookings is turned off instead of deleted. */
export const hasBookingsMessage = (n: number, what: 'trip' | 'departure') =>
  `This ${what} has ${n} booking${n === 1 ? '' : 's'}. ${
    what === 'trip' ? 'Turn it off (set inactive)' : 'Mark it cancelled'
  } instead, so booking and payment records are kept.`;
// P2003 covers NO ACTION foreign keys. An onDelete: Restrict key fails with Postgres code 23001
// (restrict_violation), which Prisma does not map to a P-code, so match it in the message too.
export const isForeignKeyViolation = (err: any) =>
  err?.code === 'P2003' || /\b23001\b|violates RESTRICT setting/.test(String(err?.message ?? ''));

/**
 * Soft delete (ADR-024): the row stays, so bookings, payments, reviews and videos keep their trip.
 * The trip is set inactive and hidden from every list. New bookings are refused because it is inactive.
 */
export async function deleteAdventure(id: string): Promise<boolean> {
  const r = await prisma.adventure.updateMany({
    where: { id, deletedAt: null },
    data: { deletedAt: new Date(), active: false, featured: false },
  });
  return r.count > 0;
}
