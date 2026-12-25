'use client';

import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import NotificationCenter from '@/frontend/components/notifications/NotificationCenter';

export default function NotificationsPage() {
  const { currentUser } = useAppAuth();

  return (
    <main className="text-forest flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6 phone:p-4 phone:space-y-3">
      <NotificationCenter userId={currentUser?.id} />
    </main>
  );
}
