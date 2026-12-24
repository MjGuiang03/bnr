// Cached public reads (ADR-033). The same trips, videos, departures and settings are read by every
// visitor, so they are kept in Next.js's data cache and dropped by tag when staff change them.
// No Redis: on Vercel this cache is shared by all server instances.
//
// Only public data goes through here. Staff pages read the database directly (src/backend/data),
// so an admin always sees the latest rows, inactive trips included.
import { unstable_cache, revalidateTag } from 'next/cache';
import * as db from './prisma';

export type CacheTag = 'adventures' | 'videos' | 'departures' | 'config';

// Lists that join the trip (video titles, departures of live trips) also carry 'adventures', so
// hiding or deleting a trip drops them too.
export const activeAdventures = unstable_cache(() => db.getAllAdventures(true), ['adventures:active'], {
  tags: ['adventures'],
});

/** Any trip by id, inactive or deleted ones included. Callers decide who may see it. */
export const adventureById = unstable_cache((id: string) => db.getAdventureById(id), ['adventures:by-id'], {
  tags: ['adventures'],
});

export const activeVideos = unstable_cache(
  (placement?: 'landing' | 'adventure', adventureId?: string) =>
    db.getAllVideos({ placement, adventureId, activeOnly: true }),
  ['videos:active'],
  { tags: ['videos', 'adventures'] }
);

export const departuresByAdventure = unstable_cache(
  (adventureId: string) => db.getDepartureBatchesByAdventure(adventureId),
  ['departures:by-trip'],
  { tags: ['departures'] }
);

export const allDepartures = unstable_cache(() => db.getAllDepartureBatches(), ['departures:all'], {
  tags: ['departures', 'adventures'],
});

export const systemConfig = unstable_cache(() => db.getSystemConfig(), ['config'], { tags: ['config'] });

/**
 * Drops cached reads after a write. `expire: 0` means the next read waits for fresh data instead of
 * getting the old copy, so seat counts and edited trips are right on the very next page load.
 * Call it from route handlers only, after the write succeeded.
 */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) revalidateTag(tag, { expire: 0 });
}
