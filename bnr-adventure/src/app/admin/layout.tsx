'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Mountain,
  Calendar,
  CalendarDays,
  CreditCard,
  ClipboardList,
  Users,
  Megaphone,
  LogOut,
  Shield,
  Menu,
  X,
  ChevronRight,
  User as UserIcon,
  BarChart3,
  ShieldAlert,
  Settings,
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
      { href: '/admin/reports', label: 'Analytics & Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Operations & Trails',
    items: [
      { href: '/admin/adventures', label: 'Adventures', icon: Mountain },
      { href: '/admin/bookings', label: 'Bookings', icon: Calendar },
      { href: '/admin/schedules', label: 'Schedules', icon: CalendarDays },
      { href: '/admin/coordinators', label: 'Trail Manifests', icon: ClipboardList },
    ],
  },
  {
    title: 'Finance & Community',
    items: [
      { href: '/admin/payments', label: 'Payments', icon: CreditCard },
      { href: '/admin/users', label: 'Users & Roles', icon: Users },
      { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
  {
    title: 'System & Security',
    items: [
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
      { href: '/admin/settings', label: 'Platform Settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const rawUser = localStorage.getItem('bnr-current-user');
    if (!rawUser) {
      router.replace('/login');
      return;
    }
    try {
      const user = JSON.parse(rawUser);
      if (user.role !== 'ADMIN') {
        router.replace('/home');
        return;
      }
      setCurrentUser(user);
    } catch {
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('bnr-current-user');
    sessionStorage.removeItem('user');
    router.push('/');
  };

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-8 h-8 text-[#183a2b] mx-auto mb-3 animate-pulse" />
          <p className="text-xs font-bold uppercase tracking-widest text-[#183a2b]">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e6] flex flex-col font-manrope">
      {/* ── TOP BAR ── */}
      <header className="sticky top-0 z-40 bg-[#183a2b] text-white h-16 flex items-center px-4 sm:px-6 border-b border-white/10 shadow-sm">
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
              <span className="grid h-9 w-9 place-items-center rounded-full border border-white/40 bg-white/10">
                <Shield className="w-4 h-4 text-[#d7dfc8]" />
              </span>
              <div>
                <span className="font-display font-semibold text-lg tracking-tight block leading-none">BNR Admin</span>
                <span className="text-[9px] uppercase tracking-widest text-white/50 font-bold">Control Panel</span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/home"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15 hover:text-white transition-all"
            >
              <ChevronRight className="w-3.5 h-3.5 rotate-180" />
              Back to App
            </Link>

            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 border border-white/15 text-xs">
              <UserIcon className="w-3.5 h-3.5 text-[#d7dfc8]" />
              <span className="font-semibold text-white max-w-[100px] truncate">{currentUser?.name}</span>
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
            className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:sticky top-16 z-40 h-[calc(100vh-4rem)] w-64 bg-[#14251c] text-white flex flex-col justify-between p-4 border-r border-white/10 transition-transform duration-300 ease-in-out shrink-0 select-none ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Scrollable Nav with Dividers and Groupings */}
          <div className="overflow-y-auto space-y-3 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {adminNavSections.map((section, idx) => (
              <div key={section.title} className={idx > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
                <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#d7dfc8]/60 px-3 mb-1 flex items-center justify-between">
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
                        className={`group flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 ${
                          active
                            ? 'bg-gradient-to-r from-white/20 to-white/10 text-white shadow-sm font-bold border-l-2 border-[#d7dfc8]'
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 transition-colors ${
                            active ? 'text-[#d7dfc8]' : 'text-white/50 group-hover:text-[#d7dfc8]'
                          }`}
                        />
                        <span>{label}</span>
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
              <div className="w-9 h-9 rounded-full bg-[#183a2b] border border-amber-400/40 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-amber-400" />
              </div>
              <div className="overflow-hidden min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{currentUser?.name}</p>
                <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">Administrator</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/80 hover:text-red-300 text-xs font-semibold transition-all duration-150"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <div className="flex-1 min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}
