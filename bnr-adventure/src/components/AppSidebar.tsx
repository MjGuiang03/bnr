'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  History,
  Settings,
  Compass,
  Shield,
  LogOut,
  User as UserIcon,
  Bell,
  Heart,
  Award,
  HelpCircle,
} from 'lucide-react';

interface AppSidebarProps {
  currentUser: any;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: any;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export default function AppSidebar({ currentUser, isOpen, onClose, onLogout }: AppSidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/home') return pathname === '/home';
    return pathname.startsWith(href);
  };

  const navSections: NavSection[] = [
    {
      title: 'Overview',
      items: [
        { href: '/home', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/adventures', label: 'Explore Trails', icon: Compass },
      ],
    },
    {
      title: 'Trips & Expeditions',
      items: [
        { href: '/my-bookings', label: 'My Bookings', icon: Calendar },
        { href: '/saved', label: 'Saved Trails', icon: Heart },
        { href: '/history', label: 'Trip History', icon: History },
        { href: '/logbook', label: 'Summit Logbook', icon: Award },
      ],
    },
    {
      title: 'Account & Support',
      items: [
        { href: '/notifications', label: 'Notifications', icon: Bell },
        { href: '/profile', label: 'Profile', icon: UserIcon },
        { href: '/settings', label: 'Settings', icon: Settings },
        { href: '/support', label: 'Help & Support', icon: HelpCircle },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:sticky top-16 z-40 h-[calc(100vh-4rem)] w-64 bg-[#14251c] text-white flex flex-col justify-between p-4 border-r border-white/10 transition-transform duration-300 ease-in-out shrink-0 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Scrollable Nav Sections */}
        <div className="overflow-y-auto space-y-3 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {navSections.map((section, idx) => (
            <div key={section.title} className={idx > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
              <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#d7dfc8]/60 px-3 mb-1 flex items-center justify-between">
                <span>{section.title}</span>
              </p>

              <nav className="space-y-0.5">
                {section.items.map(({ href, label, icon: Icon, badge }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onClose}
                      className={`group flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 ${
                        active
                          ? 'bg-gradient-to-r from-white/20 to-white/10 text-white shadow-sm font-bold border-l-2 border-[#d7dfc8]'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 transition-colors ${
                            active ? 'text-[#d7dfc8]' : 'text-white/50 group-hover:text-[#d7dfc8]'
                          }`}
                        />
                        <span>{label}</span>
                      </div>
                      {badge && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#c56a43] text-white font-bold">
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}

          {/* Admin Management Section (conditional) */}
          {currentUser?.role === 'ADMIN' && (
            <div className="pt-2.5 border-t border-white/10">
              <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-amber-300/70 px-3 mb-1">
                Administration
              </p>
              <nav className="space-y-0.5">
                <Link
                  href="/admin"
                  onClick={onClose}
                  className={`group flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 ${
                    isActive('/admin')
                      ? 'bg-amber-400/20 text-amber-200 shadow-sm font-bold border-l-2 border-amber-400'
                      : 'text-amber-300/80 hover:bg-amber-400/10 hover:text-amber-200'
                  }`}
                >
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span>Admin Console</span>
                </Link>
              </nav>
            </div>
          )}
        </div>

        {/* User Card + Sign Out Footer */}
        <div className="pt-2.5 border-t border-white/15 space-y-2 mt-2.5">
          <Link
            href="/profile"
            onClick={onClose}
            className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/5 transition-colors group"
          >
            <div className="w-9 h-9 rounded-full bg-[#183a2b] border border-white/20 flex items-center justify-center shrink-0 group-hover:border-[#d7dfc8]/50 transition-colors">
              <UserIcon className="w-4 h-4 text-[#d7dfc8]" />
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate group-hover:text-[#d7dfc8] transition-colors">
                {currentUser?.name || 'Explorer'}
              </p>
              <p className="text-[10px] text-white/50 truncate">
                {currentUser?.email || 'traveler@bnr.ph'}
              </p>
            </div>
          </Link>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/80 hover:text-red-300 text-xs font-semibold transition-all duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
