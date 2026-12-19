'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getCurrentUser, setCurrentUser as cacheUser, logout as endSession, USE_DATABASE } from '@/frontend/data/client';

/**
 * Signed-in user for member pages. Shows the cached profile at once, then confirms
 * the session with the server; an expired session sends the user to log in.
 */
export function useAppAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const toLogin = () => router.replace(`/login?next=${encodeURIComponent(pathname || '/home')}`);
    // Member pages are for travelers. Admins work from /admin (links in old notifications land there too).
    const toAdmin = () => router.replace(pathname === '/notifications' ? '/admin/notifications' : '/admin');
    const cached = getCurrentUser();
    if (cached?.role === 'ADMIN') {
      toAdmin();
      return;
    }
    if (cached) {
      setCurrentUser(cached);
      setLoading(false);
    }

    if (!USE_DATABASE) {
      // Browser-storage mode: the cached profile is the session.
      if (!cached) toLogin();
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          cacheUser(null);
          toLogin();
          return;
        }
        const { user } = await res.json();
        cacheUser(user);
        if (user?.role === 'ADMIN') {
          toAdmin();
          return;
        }
        setCurrentUser(user);
        setLoading(false);
      })
      .catch(() => {
        // Offline: keep the cached profile if there is one.
        if (!cached && !cancelled) toLogin();
      });
    return () => {
      cancelled = true;
    };
  }, [router, pathname]);

  const logout = useCallback(async () => {
    await endSession();
    router.push('/');
  }, [router]);

  const updateUser = (updated: any) => {
    cacheUser(updated);
    setCurrentUser(updated);
  };

  return { currentUser, loading, logout, updateUser };
}
