// Saved trails
import { prisma } from '@/backend/db/prisma';

export async function getSavedAdventureIds(userId: string): Promise<string[]> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { savedAdventureIds: true } });
  return u?.savedAdventureIds ?? [];
}

export async function toggleSavedAdventure(userId: string, adventureId: string): Promise<string[]> {
  const current = await getSavedAdventureIds(userId);
  const updated = current.includes(adventureId) ? current.filter((id) => id !== adventureId) : [...current, adventureId];
  await prisma.user.update({ where: { id: userId }, data: { savedAdventureIds: updated } });
  return updated;
}
