// Notifications
import { prisma } from '@/backend/db/prisma';
import type { Notification, NotificationFilter, NotificationList } from '@/shared/types';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';
import { out, outAll } from './shared';

// The columns a page shows (dedupeKey is internal).
const NOTIFICATION_FIELDS = { id: true, userId: true, title: true, message: true, type: true, read: true, linkUrl: true, announcementId: true, createdAt: true } as const;

// Every row belongs to one user. Announcements are copied per user by src/backend/services/notify.ts.
export async function getAllNotifications(userId?: string): Promise<Notification[]> {
  const rows = await prisma.notification.findMany({
    where: userId ? { userId } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return outAll<Notification>(rows);
}

/** One page of a user's notifications, newest first, with the count of each type and of unread ones. */
export async function listNotifications(userId: string, { type = 'all', page = 1 }: { type?: NotificationFilter; page?: number }): Promise<NotificationList> {
  const where = { userId, ...(type !== 'all' ? { type } : {}) };
  const [rows, byType, unread] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * ROWS_PER_PAGE, take: ROWS_PER_PAGE, select: NOTIFICATION_FIELDS }),
    prisma.notification.groupBy({ by: ['type'], where: { userId }, _count: { _all: true } }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);
  const counts = { all: 0, booking: 0, advisory: 0, payment: 0, coordinator: 0, support: 0, account: 0 } as Record<NotificationFilter, number>;
  for (const g of byType) {
    counts.all += g._count._all;
    if (g.type in counts) counts[g.type as NotificationFilter] += g._count._all;
  }
  return { rows: outAll<Notification>(rows), total: counts[type] ?? 0, page, pageSize: ROWS_PER_PAGE, counts, unread };
}

export async function createNotification(notif: Omit<Notification, 'id' | 'read' | 'createdAt'>): Promise<Notification> {
  return out<Notification>(
    await prisma.notification.create({
      data: { userId: notif.userId, title: notif.title, message: notif.message, type: notif.type, linkUrl: notif.linkUrl },
    })
  );
}

export async function getNotificationById(id: string) {
  return prisma.notification.findUnique({ where: { id } });
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  return (await prisma.notification.updateMany({ where: { id }, data: { read: true } })).count > 0;
}

export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return true;
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, read: false } });
}
