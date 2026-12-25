'use client';

import { useCallback, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { User } from '@/shared/types';
import { setCurrentUser as cacheUser, logout as endSession } from '@/frontend/data/client';
import { useSession } from '@/frontend/hooks/useSession';

/**
 * Signed-in user for member pages. Shows the stored profile at once; the session check is shared
 * by every page and layout (useSession), so a page adds no request of its own.
 */
export function useAppAuth() {
  const router = useRouter();
  const { user, loading } = useSession();

  const logout = useCallback(async () => {
    await endSession();
    router.push('/');
  }, [router]);

  /** Saves a changed profile (settings page); every page that shows it updates. */
  const updateUser = useCallback((updated: User) => cacheUser(updated), []);

  return { currentUser: user, loading, logout, updateUser };
}

/**
 * Keeps member pages for travelers, in the member layout: a missing or expired session goes to the
 * login panel, and an admin goes to the admin side (links in old notifications land there too).
 * Offline with a stored profile, the page stays open.
 */
export function useMemberGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signedOut, unknown } = useSession();
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (signedOut || unknown) router.replace(`/?auth=login&next=${encodeURIComponent(pathname || '/home')}`);
    else if (isAdmin) router.replace(pathname === '/notifications' ? '/admin/notifications' : '/admin');
  }, [signedOut, unknown, isAdmin, router, pathname]);
}
