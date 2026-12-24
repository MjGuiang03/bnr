'use client';

// The signed-in traveler's saved trips. Every trip card on a page shares one request, and saving
// or removing a trip updates every card and the Saved page at once, before the server answers.
import { useCallback } from 'react';
import { mutate } from 'swr';
import { rpcKey, useRpc } from '@/frontend/data/hooks';
import { toggleSavedAdventure } from '@/frontend/data/client';
import { useCachedProfile } from '@/frontend/hooks/useSession';

export function useSavedTrips() {
  const user = useCachedProfile();
  const userId = user?.id ?? '';
  const { data, isLoading } = useRpc(userId ? 'getSavedAdventureIds' : null, [userId], { dedupingInterval: 30_000 });
  const savedIds = data ?? [];

  /** Saves or removes a trip. Resolves with the new list; on failure the cards go back and it throws.
   *  The same function on every render, so memoized cards do not re-render because of it. */
  const toggle = useCallback(
    (adventureId: string): Promise<string[]> => {
      if (!userId) return Promise.reject(new Error('Log in to save trips.'));
      const flip = (ids: string[] = []) =>
        ids.includes(adventureId) ? ids.filter((id) => id !== adventureId) : [...ids, adventureId];
      return mutate(rpcKey('getSavedAdventureIds', userId), toggleSavedAdventure(userId, adventureId), {
        optimisticData: flip,
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      }) as Promise<string[]>;
    },
    [userId]
  );

  return {
    savedIds,
    isSaved: (adventureId: string) => savedIds.includes(adventureId),
    toggle,
    signedIn: !!userId,
    /** The first answer is on its way, or the stored profile is still being read. */
    loading: user === undefined || isLoading,
  };
}
