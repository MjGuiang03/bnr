'use client';

// Header, sidebar and sign-in check for the member pages (home, bookings, saved, notifications,
// profile, settings, support). They stay mounted while the traveler moves between these pages, so
// the session check and the unread count are not asked for again on every page.
import { useCallback, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import { useAppAuth, useMemberGuard } from '@/frontend/hooks/useAppAuth';

export default function MemberShellLayout({ children }: { children: ReactNode }) {
  useMemberGuard();
  const { currentUser, logout } = useAppAuth();
  const pathname = usePathname();
  // The page where the menu was opened. Going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const isSidebarOpen = openOn === pathname;
  const closeSidebar = useCallback(() => setOpenOn(null), []);

  return (
    <div className="min-h-screen bg-sand flex flex-col font-manrope">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setOpenOn(isSidebarOpen ? null : pathname)}
        onLogout={logout}
      />
      <div className="flex flex-1">
        <AppSidebar currentUser={currentUser} isOpen={isSidebarOpen} onClose={closeSidebar} onLogout={logout} />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
