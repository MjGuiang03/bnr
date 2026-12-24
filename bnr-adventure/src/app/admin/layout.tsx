'use client';

import { AdminShellSkeleton } from '@/frontend/components/skeletons/AdminSkeletons';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import OfflineBanner from '@/frontend/components/admin/OfflineBanner';
import { logout } from '@/frontend/data/client';
import Logo from '@/frontend/components/ui/Logo';
import { useUnreadCount } from '@/frontend/hooks/useUnreadCount';
import {
  LayoutDashboard,
  Mountain,
  Calendar,
  ClipboardList,
  Users,
  Megaphone,
  MessageSquareText,
  LifeBuoy,
  LogOut,
  Shield,
  Menu,
  X,
  User as UserIcon,
  BarChart3,
  ShieldAlert,
  Settings,
  Video,
  Bell,
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface AdminNavSection {
  title: string;
  items: {
    href: string;
    label: string;
    icon: any;
  }[];
}

const adminNavSections: AdminNavSection[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Operations & Trails',
    items: [
      { href: '/admin/adventures', label: 'Adventures', icon: Mountain },
      { href: '/admin/bookings', label: 'Bookings & payments', icon: Calendar },
      { href: '/admin/coordinators', label: 'Joiner list', icon: ClipboardList },
      { href: '/admin/videos', label: 'Videos', icon: Video },
    ],
  },
  {
    title: 'Finance & Community',
    items: [
      { href: '/admin/users', label: 'Users and roles', icon: Users },
      { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { href: '/admin/feedback', label: 'Traveler feedback', icon: MessageSquareText },
      { href: '/admin/support', label: 'Support tickets', icon: LifeBuoy },
    ],
  },
  {
    title: 'System & Security',
    items: [
      { href: '/admin/audit-logs', label: 'Audit logs', icon: ShieldAlert },
      { href: '/admin/settings', label: 'Platform settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const unread = useUnreadCount(currentUser?.id);
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  useEffect(() => {
    // Middleware already blocks non-admins; this loads the profile for the top bar.
    fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          router.replace('/login?next=/admin');
          return;
        }
        const { user } = await res.json();
        if (user.role !== 'ADMIN') {
          router.replace('/home');
          return;
        }
        localStorage.setItem('bnr-current-user', JSON.stringify(user));
        setCurrentUser(user);
      })
      .catch(() => router.replace('/login?next=/admin'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  if (loading || !currentUser) return <AdminShellSkeleton />;

  return (
    <div className="admin-surfaces min-h-screen bg-sand flex flex-col font-manrope">
      {/* ── TOP BAR ── */}
      <header className="sticky top-0 z-40 bg-forest text-white h-12 flex items-center px-4 sm:px-6 border-b border-white/10 phone:hidden">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-xl hover:bg-white/10 transition-colors"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/admin" className="flex items-center gap-2.5">
              <Logo size={28} />
              <div>
                <span className="font-display font-medium text-base tracking-tight block leading-none">BNR Admin</span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">

            <Link
              href="/admin/notifications"
              className="relative p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              title="Notifications"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay-deep px-1 text-2xs font-semibold leading-none text-white tabular-nums">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 border border-white/15 text-xs">
              <UserIcon className="w-3.5 h-3.5 text-moss" />
              <span className="font-medium text-white max-w-[100px] truncate">{currentUser?.name}</span>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-red-500/25 px-3 py-1.5 text-xs text-white transition-colors"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── SIDEBAR ── */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-40 lg:hidden phone:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:sticky top-12 z-40 h-[calc(100dvh-3rem)] w-56 bg-forest-night text-white flex flex-col justify-between p-3 border-r border-white/10 transition-transform duration-300 ease-in-out shrink-0 select-none phone:hidden ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Scrollable Nav with Dividers and Groupings */}
          <div className="overflow-y-auto space-y-3 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {adminNavSections.map((section, idx) => (
              <div key={section.title} className={idx > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
                <p className="text-xs font-medium text-moss/50 px-2.5 mb-1 flex items-center justify-between">
                  <span>{section.title}</span>
                </p>

                <nav className="space-y-0.5">
                  {section.items.map(({ href, label, icon: Icon }) => {
                    const active = isActive(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setSidebarOpen(false)}
                        className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] leading-5 transition-colors duration-150 ${
                          active
                            ? 'bg-white/12 text-white font-medium'
                            : 'text-white/70 hover:bg-white/8 hover:text-white font-normal'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                            active ? 'text-moss' : 'text-white/50 group-hover:text-moss'
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          {/* Admin User Card + Sign Out Footer */}
          <div className="pt-2.5 border-t border-white/15 space-y-2 mt-2.5">
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5 border border-white/10">
              <div className="w-9 h-9 rounded-full bg-forest border border-amber-400/40 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-amber-400" />
              </div>
              <div className="overflow-hidden min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">{currentUser?.name}</p>
                <p className="text-xs text-amber-300 font-medium">Administrator</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/80 hover:text-red-300 text-xs font-medium transition-colors duration-150"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <div className="flex-1 min-w-0">
          <OfflineBanner />
          {children}
        </div>
      </div>
    </div>
  );
}
