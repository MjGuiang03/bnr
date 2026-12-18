// Announcements
import { prisma } from '@/backend/db/prisma';
import type { Announcement } from '@/shared/types';
import { out, outAll } from './shared';
import { createNotification } from './notifications';

export async function createAnnouncement(
  title: string,
  content: string,
  targetRole: 'all' | 'users' | 'coordinators' | 'admins',
  priority: 'low' | 'medium' | 'high',
  coordinatorId: string = 'admin'
): Promise<Announcement> {
  const now = new Date();
  const row = await prisma.announcement.create({
    data: {
      title,
      content,
      targetRole,
      priority,
      coordinatorId,
      startDate: now.toISOString(),
      endDate: new Date(now.getTime() + 7 * 86400000).toISOString(),
    },
  });
  if (targetRole === 'all' || targetRole === 'users') {
    await createNotification({ userId: 'all', title, message: content, type: 'advisory' });
  }
  return out<Announcement>(row);
}

export async function getAllAnnouncements(): Promise<Announcement[]> {
  return outAll<Announcement>(await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } }));
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
  return (await prisma.announcement.deleteMany({ where: { id } })).count > 0;
}
