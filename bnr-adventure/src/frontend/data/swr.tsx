'use client';

// Browser data cache (SWR, ADR-033). Every read is kept by key and shown at once on the next visit,
// then refreshed in the background. Mounted once in src/app/layout.tsx.
import { useEffect, type ReactNode } from 'react';
import { SWRConfig, mutate } from 'swr';
import type { User } from '@/shared/types';
import { PROFILE_KEY, RpcError, SESSION_EVENT } from '@/frontend/data/rpc';
import { SESSION_KEY } from '@/frontend/hooks/useSession';

// Errors that a retry cannot fix: bad input, signed out, not allowed, not found, conflict, rate limit.
const FINAL = new Set([400, 401, 403, 404, 409, 429]);

/** Forgets every cached read. */
export function clearDataCache() {
  return mutate(() => true, undefined, { revalidate: false });
}

async function sessionChanged(user: User | null) {
  if (user) {
    await mutate(SESSION_KEY, user, { revalidate: false });
    return;
  }
  // Signed out or the session expired: drop everything, so the next person on this device sees nothing.
  await clearDataCache();
  await mutate(SESSION_KEY, null, { revalidate: false });
}

export default function DataProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onSession = (e: Event) => void sessionChanged((e as CustomEvent<User | null>).detail ?? null);
    // Another tab signed in or out.
    const onStorage = (e: Event) => {
      if (!(e instanceof StorageEvent) || e.key !== PROFILE_KEY) return;
      let user: User | null = null;
      try {
        user = e.newValue ? (JSON.parse(e.newValue) as User) : null;
      } catch {
        /* unreadable profile: treat as signed out */
      }
      void sessionChanged(user);
    };
    window.addEventListener(SESSION_EVENT, onSession);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SESSION_EVENT, onSession);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return (
    <SWRConfig
      value={{
        dedupingInterval: 5_000,
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        shouldRetryOnError: (err) => !(err instanceof RpcError && FINAL.has(err.status)),
        errorRetryCount: 3,
      }}
    >
      {children}
    </SWRConfig>
  );
}
