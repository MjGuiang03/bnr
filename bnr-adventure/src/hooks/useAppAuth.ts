'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function useAppAuth() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const rawUser = localStorage.getItem('bnr-current-user') || sessionStorage.getItem('user');
    if (!rawUser) {
      router.replace('/login');
      return;
    }
    try {
      setCurrentUser(JSON.parse(rawUser));
    } catch {
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const logout = () => {
    localStorage.removeItem('bnr-current-user');
    sessionStorage.removeItem('user');
    router.push('/');
  };

  const updateUser = (updated: any) => {
    localStorage.setItem('bnr-current-user', JSON.stringify(updated));
    setCurrentUser(updated);
  };

  return { currentUser, loading, logout, updateUser };
}
