'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Calendar,
  Settings,
  Compass,
  Shield,
  LogOut,
  User as UserIcon,
  Bell,
  Heart,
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
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/home') return pathname === '/home';
    return pathname.startsWith(href);
  };

  const navSections: NavSection[] = [
    {
      title: 'Overview',
      items: [
        { href: '/home', label: 'Home', icon: Home },
        { href: '/adventures', label: 'Explore trails', icon: Compass },
      ],
    },
    {
      title: 'Trips & Expeditions',
      items: [
        { href: '/my-bookings', label: 'My bookings', icon: Calendar },
        { href: '/saved', label: 'Saved trails', icon: Heart },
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
          className="fixed inset-0 bg-black/60 z-40 lg:hidden phone:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:sticky top-16 z-40 h-[calc(100dvh-4rem)] w-56 bg-forest-night text-white flex flex-col justify-between p-3 border-r border-white/10 transition-transform duration-300 ease-in-out shrink-0 select-none phone:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Scrollable Nav Sections */}
        <div className="overflow-y-auto space-y-3 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {navSections.map((section, idx) => (
            <div key={section.title} className={idx > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
              <p className="text-xs font-medium text-moss/50 px-2.5 mb-1 flex items-center justify-between">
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
                      className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] leading-5 transition-colors duration-150 ${
                        active
                          ? 'bg-white/12 text-white font-medium'
                          : 'text-white/70 hover:bg-white/8 hover:text-white font-normal'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                            active ? 'text-moss' : 'text-white/50 group-hover:text-moss'
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </div>
                      {badge && (
                        <span className="text-xs px-1.5 py-0.5 rounded-full bg-clay text-white font-medium">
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
              <p className="text-xs font-medium text-amber-300/65 px-2.5 mb-1">
                Administration
              </p>
              <nav className="space-y-0.5">
                <Link
                  href="/admin"
                  onClick={onClose}
                  className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] leading-5 transition-colors duration-150 ${
                    isActive('/admin')
                      ? 'bg-amber-400/15 text-amber-200 font-medium'
                      : 'text-amber-300/80 hover:bg-amber-400/10 hover:text-amber-200 font-normal'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">Admin console</span>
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
            <div className="w-9 h-9 rounded-full bg-forest border border-white/20 flex items-center justify-center shrink-0 group-hover:border-moss/50 transition-colors">
              <UserIcon className="w-4 h-4 text-moss" />
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate group-hover:text-moss transition-colors">
                {currentUser?.name || 'Explorer'}
              </p>
              <p className="text-xs text-white/50 truncate">
                {currentUser?.email || 'traveler@bnr.ph'}
              </p>
            </div>
          </Link>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/80 hover:text-red-300 text-xs font-semibold transition-colors duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
