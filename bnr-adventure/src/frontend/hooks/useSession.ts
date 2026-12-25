'use client';

// The signed-in user, for layouts and pages.
// - useCachedProfile(): the profile saved at login (localStorage). Display only; makes no request.
// - useSession(): the same profile, confirmed by GET /api/auth/me. Every caller shares one request
//   (SWR), repeated at most once a minute, so moving between pages does not ask the server again.
import { useMemo, useSyncExternalStore } from 'react';
import useSWR from 'swr';
import type { User } from '@/shared/types';
import { PROFILE_KEY, setCurrentUser } from '@/frontend/data/client';
import { timeoutSignal } from '@/frontend/data/rpc';

export const SESSION_KEY = '/api/auth/me';

function subscribe(onChange: () => void) {
  // setCurrentUser fires 'storage' in this tab; the browser fires it when another tab changes the profile.
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}
const readProfile = () => {
  try {
    return localStorage.getItem(PROFILE_KEY);
  } catch {
    return null;
  }
};

/** The stored profile. undefined while the page hydrates, because the server has no profile to show. */
export function useCachedProfile(): User | null | undefined {
  const raw = useSyncExternalStore(subscribe, readProfile, () => undefined);
  return useMemo(() => {
    if (raw === undefined) return undefined;
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }, [raw]);
}

async function fetchSession(): Promise<User | null> {
  // Gives up after 15 s on a stalled connection; the stored profile keeps the page usable meanwhile.
  const res = await fetch(SESSION_KEY, { credentials: 'same-origin', cache: 'no-store', signal: timeoutSignal(15_000) });
  if (res.status === 401) {
    setCurrentUser(null);
    return null;
  }
  if (!res.ok) throw new Error('We couldn’t check your session.');
  const { user } = await res.json();
  setCurrentUser(user ?? null);
  return user ?? null;
}

export function useSession() {
  const cached = useCachedProfile();
  const { data, error } = useSWR<User | null>(SESSION_KEY, fetchSession, {
    dedupingInterval: 60_000,
    focusThrottleInterval: 60_000,
    shouldRetryOnError: false,
  });
  const user = data !== undefined ? data : (cached ?? null);
  return {
    /** The server's answer once it arrives, the stored profile until then. */
    user,
    /** Nothing to show yet: no stored profile and no answer from the server. */
    loading: data === undefined && !cached && !error,
    /** The server said the session is missing or expired. */
    signedOut: data === null,
    /** The check failed (offline) and there is no stored profile to fall back on. */
    unknown: data === undefined && !!error && cached === null,
  };
}
