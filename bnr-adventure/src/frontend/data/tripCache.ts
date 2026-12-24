'use client';

// Keeps the cached copies of a trip and its departures in step across the admin pages after a
// write (the list, the trip page and the edit form), so the next page shows the change at once
// without asking the server for whole tables again. The public pages refresh on their own.
import type { Adventure, DepartureBatch } from '@/shared/types';
import { setRpc } from './hooks';

const byDeparture = (a: DepartureBatch, b: DepartureBatch) => a.departureDate.localeCompare(b.departureDate);

/**
 * A trip the server saved: the admin list, the trip page and the edit form show it. A page whose own
 * list already shows the change optimistically passes `list: false`, so this write cannot replace
 * other changes still on their way.
 */
export function tripSaved(saved: Adventure, { list = true }: { list?: boolean } = {}) {
  return Promise.all([
    list && setRpc('getAllAdventures', [false], (trips) => trips?.map((a) => (a.id === saved.id ? saved : a))),
    setRpc('getAdventureById', [saved.id], saved),
    setRpc('getAdventureAdminView', [saved.id], (view) => view && { ...view, adventure: saved }),
  ]);
}

/** A deleted trip leaves the admin list, with its departures. */
export function tripDeleted(id: string) {
  return Promise.all([
    setRpc('getAllAdventures', [false], (list) => list?.filter((a) => a.id !== id)),
    setRpc('getAllDepartureBatches', [], (list) => list?.filter((b) => b.adventureId !== id)),
  ]);
}

/** New departures join the lists, earliest first. */
export function departuresAdded(added: DepartureBatch[]) {
  if (!added.length) return Promise.resolve([]);
  const trips = Array.from(new Set(added.map((b) => b.adventureId)));
  return Promise.all([
    setRpc('getAllDepartureBatches', [], (list) => list && [...list, ...added].sort(byDeparture)),
    ...trips.map((id) =>
      setRpc('getAdventureAdminView', [id], (view) =>
        view && { ...view, departures: [...view.departures, ...added.filter((b) => b.adventureId === id)].sort(byDeparture) }
      )
    ),
  ]);
}

/** A departure the server saved (for example a new status). */
export function departureSaved(saved: DepartureBatch) {
  const swap = (list: DepartureBatch[]) => list.map((b) => (b.id === saved.id ? saved : b));
  return Promise.all([
    setRpc('getAllDepartureBatches', [], (list) => list && swap(list)),
    setRpc('getAdventureAdminView', [saved.adventureId], (view) => view && { ...view, departures: swap(view.departures) }),
  ]);
}

/** A removed departure leaves the lists. */
export function departureRemoved(removed: Pick<DepartureBatch, 'id' | 'adventureId'>) {
  const drop = (list: DepartureBatch[]) => list.filter((b) => b.id !== removed.id);
  return Promise.all([
    setRpc('getAllDepartureBatches', [], (list) => list && drop(list)),
    setRpc('getAdventureAdminView', [removed.adventureId], (view) => view && { ...view, departures: drop(view.departures) }),
  ]);
}
