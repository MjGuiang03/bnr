'use client';

import { useState } from 'react';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import NotificationCenter from '@/frontend/components/notifications/NotificationCenter';

export default function NotificationsPage() {
  const { currentUser, logout } = useAppAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-sand font-manrope text-forest flex flex-col">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col lg:flex-row">
        <AppSidebar
          currentUser={currentUser}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={logout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6 phone:p-4 phone:space-y-3">
          <NotificationCenter userId={currentUser?.id} />
        </main>
      </div>
    </div>
  );
}
