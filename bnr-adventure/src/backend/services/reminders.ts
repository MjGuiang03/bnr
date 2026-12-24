// Daily reminders, run by the cron route (src/app/api/cron/reminders/route.ts).
// Each reminder has a dedupe key, so running twice in a day sends nothing new.
import { prisma } from '@/backend/db/prisma';
import { notifyMany, onDate, type NotifyInput } from './notify';
import { sortPickups } from '@/shared/lib/tripDate';
import type { PickupPoint } from '@/shared/types';

const DAY = 86_400_000;
/** Unpaid bookings get one reminder once they are this old. */
const PAYMENT_REMINDER_AFTER_DAYS = 2;
/** Read notifications older than this are deleted. */
const KEEP_READ_DAYS = 90;

/** A date in the Philippines, as YYYY-MM-DD, `days` from now. */
const datePH = (now: Date, days = 0) => new Date(now.getTime() + 8 * 3600_000 + days * DAY).toISOString().slice(0, 10);

export async function sendDailyReminders(now = new Date()) {
  const today = datePH(now);
  const tomorrow = datePH(now, 1);
  const inThreeDays = datePH(now, 3);
  const select = { id: true, userId: true, adventureTitle: true, date: true } as const;

  // Booking.date is YYYY-MM-DD, so string comparison is date order.
  const [unpaid, noWaiver, tripTomorrow] = await Promise.all([
    prisma.booking.findMany({
      where: {
        status: 'pending',
        paymentStatus: { in: ['unpaid', 'rejected'] },
        createdAt: { lte: new Date(now.getTime() - PAYMENT_REMINDER_AFTER_DAYS * DAY) },
        date: { gte: today },
      },
      select,
    }),
    prisma.booking.findMany({
      where: { status: 'confirmed', waiverSigned: false, date: { gte: today, lte: inThreeDays } },
      select,
    }),
    // The cron runs at 8 AM Manila, after early pickups, so the night-before reminder carries the pickup time.
    prisma.booking.findMany({
      where: { status: 'confirmed', date: tomorrow },
      select: { ...select, adventure: { select: { pickupPoints: true } } },
    }),
  ]);

  const list: NotifyInput[] = [
    ...unpaid.map((b) => ({
      to: [b.userId],
      type: 'payment' as const,
      title: 'Payment still needed',
      message: `Your booking for ${b.adventureTitle}${onDate(b.date)} doesn’t hold a seat yet. Upload your payment to secure one before the departure fills up.`,
      linkUrl: `/bookings/${b.id}/payment`,
      dedupeKey: `remind-payment:${b.id}`,
      email: 'optional' as const,
    })),
    ...noWaiver.map((b) => ({
      to: [b.userId],
      type: 'booking' as const,
      title: 'Sign your waiver before the trip',
      message: `${b.adventureTitle}${onDate(b.date)} is coming up. Sign the waiver and add your emergency contact so you can check in.`,
      linkUrl: `/bookings/${b.id}/prep`,
      dedupeKey: `remind-waiver:${b.id}`,
      email: 'optional' as const,
    })),
    ...tripTomorrow.map((b) => {
      const [first] = sortPickups((b.adventure?.pickupPoints ?? []) as unknown as PickupPoint[]);
      const pickup = first ? ` First pickup: ${first.time ? `${first.time} at ` : ''}${first.place}.` : '';
      return {
        to: [b.userId],
        type: 'booking' as const,
        title: 'Your trip is tomorrow',
        message: `${b.adventureTitle} leaves tomorrow.${pickup} Open your voucher for the pickup points and hotline.`,
        linkUrl: `/bookings/${b.id}`,
        dedupeKey: `remind-trip:${b.id}`,
        email: 'optional' as const,
      };
    }),
  ];
  await notifyMany(list);

  const { count: deleted } = await prisma.notification.deleteMany({
    where: { read: true, createdAt: { lt: new Date(now.getTime() - KEEP_READ_DAYS * DAY) } },
  });

  return { paymentReminders: unpaid.length, waiverReminders: noWaiver.length, tripReminders: tripTomorrow.length, deleted };
}
