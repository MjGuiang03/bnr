// Push subscriptions: one row per browser or device (src/backend/services/push.ts sends to them).
import { prisma } from '@/backend/db/prisma';
import type { PushSubscriptionInput } from '@/shared/types';

/** Devices kept per user; the oldest beyond this are removed. */
const MAX_DEVICES = 10;

/** Saves this device for the user. A device that was signed in as someone else moves to this user. */
export async function createPushSubscription(userId: string, sub: PushSubscriptionInput): Promise<boolean> {
  await prisma.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: { userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
  });
  const extra = await prisma.pushSubscription.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    skip: MAX_DEVICES,
    select: { id: true },
  });
  if (extra.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
  return true;
}

/** Removes this device for the user (turned off, or signing out). */
export async function deletePushSubscription(userId: string, endpoint: string): Promise<boolean> {
  return (await prisma.pushSubscription.deleteMany({ where: { userId, endpoint } })).count > 0;
}
