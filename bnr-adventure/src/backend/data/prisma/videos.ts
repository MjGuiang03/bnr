// Videos
import { prisma } from '@/backend/db/prisma';
import type { VideoItem } from '@/shared/types';
import type { Prisma } from '@/generated/prisma/client';
import { out, pick, VIDEO_FIELDS } from './shared';

// Every read and write returns the trip's title with the video, so a saved row looks like a listed one.
const withTrip = { adventure: { select: { title: true } } } as const;
const toVideo = ({ adventure, ...v }: Prisma.VideoGetPayload<{ include: typeof withTrip }>) =>
  out<VideoItem>({ ...v, adventureTitle: adventure?.title ?? null });

export async function getAllVideos(filters?: {
  placement?: 'landing' | 'adventure';
  adventureId?: string;
  activeOnly?: boolean;
}): Promise<VideoItem[]> {
  const rows = await prisma.video.findMany({
    where: {
      // Videos of a soft-deleted trip (ADR-024) are left out, as they were when the trip row was removed.
      OR: [{ adventureId: null }, { adventure: { deletedAt: null } }],
      ...(filters?.activeOnly ? { active: true } : {}),
      ...(filters?.placement ? { placement: filters.placement } : {}),
      ...(filters?.adventureId ? { adventureId: filters.adventureId } : {}),
    },
    include: withTrip,
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(toVideo);
}

export async function createVideo(videoData: Omit<VideoItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<VideoItem> {
  const data: any = pick<VideoItem>(videoData, VIDEO_FIELDS);
  if (data.placement !== 'adventure') data.adventureId = null;
  return toVideo(await prisma.video.create({ data, include: withTrip }));
}

export async function updateVideo(id: string, updates: Partial<VideoItem>): Promise<VideoItem | null> {
  try {
    return toVideo(await prisma.video.update({ where: { id }, data: pick<VideoItem>(updates, VIDEO_FIELDS) as any, include: withTrip }));
  } catch {
    return null;
  }
}

export async function deleteVideo(id: string): Promise<VideoItem | null> {
  try {
    return out<VideoItem>(await prisma.video.delete({ where: { id } }));
  } catch {
    return null;
  }
}
