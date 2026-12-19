// Notifications
import { prisma } from '@/backend/db/prisma';
import type { Notification } from '@/shared/types';
import { out, outAll } from './shared';

// Every row belongs to one user. Announcements are copied per user by src/backend/services/notify.ts.
export async function getAllNotifications(userId?: string): Promise<Notification[]> {
  const rows = await prisma.notification.findMany({
    where: userId ? { userId } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return outAll<Notification>(rows);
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
