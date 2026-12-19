'use client';

import { useEffect, useState } from 'react';
import NotificationCenter from '@/frontend/components/notifications/NotificationCenter';
import { getCurrentUser } from '@/frontend/data/client';

// Admin notifications: new payments to review, cancellations, support tickets.
export default function AdminNotificationsPage() {
  // The admin layout has already confirmed the session and cached the profile.
  const [userId, setUserId] = useState<string>();
  useEffect(() => setUserId(getCurrentUser()?.id), []);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 phone:px-4 phone:py-3 phone:space-y-3 font-manrope">
      <NotificationCenter userId={userId} emptyText="New payments, cancellations and support requests will show up here." />
    </main>
  );
}
