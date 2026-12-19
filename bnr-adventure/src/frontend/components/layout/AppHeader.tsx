'use client';

import Link from 'next/link';
import { User as UserIcon, LogOut, Menu, Settings, X, Bell } from 'lucide-react';
import Logo from '@/frontend/components/ui/Logo';
import { useUnreadCount } from '@/frontend/hooks/useUnreadCount';

interface AppHeaderProps {
  currentUser: any;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onLogout: () => void;
}

export default function AppHeader({
  currentUser,
  isSidebarOpen,
  onToggleSidebar,
  onLogout,
}: AppHeaderProps) {
  const unread = useUnreadCount(currentUser?.id);
  return (
    <header className="sticky top-0 z-40 bg-forest text-white border-b border-white/10 shadow-sm h-16 flex items-center px-4 sm:px-6 phone:hidden">
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
            aria-label="Toggle menu"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/home" className="flex items-center gap-2.5">
            <Logo size={36} />
            <span className="font-display font-semibold text-lg tracking-tight">Biyahe ni Ray</span>
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/notifications"
            className="relative p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
            title="Notifications & Advisories"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay-deep px-1 text-2xs font-semibold leading-none text-white tabular-nums">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>

          <Link
            href="/settings"
            className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>

          <Link
            href="/profile"
            className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 border border-white/15 text-xs hover:bg-white/15 transition-colors"
          >
            <UserIcon className="w-3.5 h-3.5 text-moss" />
            <span className="font-semibold text-white max-w-[120px] truncate">
              {currentUser?.name || 'Explorer'}
            </span>
          </Link>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-red-500/25 px-3 py-1.5 text-xs text-white transition-colors"
            title="Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
