// Reads for the server-rendered public pages: /, /adventures and /adventures/[id] (ADR-035).
// They go through the shared cache (cached.ts) and show visitors what the public RPC reads show them:
// active trips only, without the drivers.
import { cache } from 'react';
import * as cached from './cached';
import { todayPH, tripDay } from '@/shared/lib/tripDate';
import type { Adventure, DepartureBatch, VideoItem } from '@/shared/types';

/** What a visitor may see of a trip: everything except the drivers (names and phone numbers). */
export const publicTrip = (trip: Adventure): Adventure => ({ ...trip, drivers: undefined });

const building = process.env.NEXT_PHASE === 'phase-production-build';

/**
 * A failed read at build time gives the fallback, so `next build` finishes without the database and
 * the page fills in when it is next regenerated. At run time the error is thrown: Next.js then keeps
 * serving the last good page instead of caching an empty one.
 */
async function read<T>(what: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (err) {
    if (!building) throw err;
    console.warn(`Prerendering without ${what}: ${err instanceof Error ? err.message : String(err)}`);
    return fallback;
  }
}

/** Every active trip, in the admin's order. */
export const getPublicTrips = () =>
  read('trips', async () => (await cached.activeAdventures()).map(publicTrip), [] as Adventure[]);

/**
 * What the trip page shows: an open trip, a hidden one (closed for booking or deleted, so only staff
 * may see it), or none. Asked by the page and its metadata; React's cache makes it one read a render.
 * At build time a failed read counts as hidden, so the browser loads the trip instead.
 */
export type TripPage = { kind: 'open'; trip: Adventure } | { kind: 'hidden' } | { kind: 'missing' };
export const getTripPage = cache((id: string) =>
  read<TripPage>(
    'the trip',
    async () => {
      const trip = await cached.adventureById(id);
      if (!trip) return { kind: 'missing' };
      return trip.active ? { kind: 'open', trip: publicTrip(trip) } : { kind: 'hidden' };
    },
    { kind: 'hidden' }
  )
);

export const getLandingVideos = () =>
  read('landing videos', () => cached.activeVideos('landing'), [] as VideoItem[]);

export const getTripVideos = (adventureId: string) =>
  read('trip videos', () => cached.activeVideos('adventure', adventureId), [] as VideoItem[]);

/** The trip's departures that can still be booked, earliest first (the booking form's date tiles). */
export const getBookableDepartures = (adventureId: string) =>
  read(
    'departures',
    async () => {
      const today = todayPH();
      return (await cached.departuresByAdventure(adventureId))
        .filter((b) => tripDay(b.departureDate) >= today && b.status !== 'cancelled' && b.status !== 'completed')
        .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
    },
    [] as DepartureBatch[]
  );
