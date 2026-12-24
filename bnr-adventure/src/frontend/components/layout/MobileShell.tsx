'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Calendar,
  ClipboardList,
  Compass,
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Megaphone,
  MessageSquareText,
  LifeBuoy,
  MoreHorizontal,
  Mountain,
  Settings,
  ShieldAlert,
  User as UserIcon,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';
import Dialog from '@/frontend/components/ui/Dialog';
import { logout } from '@/frontend/data/client';
import { useUnreadCount } from '@/frontend/hooks/useUnreadCount';
import { isPhone, prefersReducedMotion, usePhone } from '@/frontend/hooks/usePhone';

interface Tab {
  href: string;
  label: string;
  icon: LucideIcon;
}

const GUEST_TABS: Tab[] = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/adventures', label: 'Explore', icon: Compass },
  { href: '/my-bookings', label: 'Bookings', icon: Calendar },
  { href: '/login', label: 'Log in', icon: LogIn },
];

const MEMBER_TABS: Tab[] = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/adventures', label: 'Explore', icon: Compass },
  { href: '/my-bookings', label: 'Bookings', icon: Calendar },
  { href: '/saved', label: 'Saved', icon: Heart },
  { href: '/profile', label: 'Profile', icon: UserIcon },
];

const ADMIN_TABS: Tab[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/bookings', label: 'Bookings', icon: Calendar },
  { href: '/admin/adventures', label: 'Trips', icon: Mountain },
  { href: '/admin/coordinators', label: 'Joiners', icon: ClipboardList },
];

// The rest of the admin sidebar, in the "More" sheet.
const ADMIN_MORE: Tab[] = [
  { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { href: '/admin/videos', label: 'Videos', icon: Video },
  { href: '/admin/users', label: 'Users and roles', icon: Users },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/admin/feedback', label: 'Traveler feedback', icon: MessageSquareText },
  { href: '/admin/support', label: 'Support tickets', icon: LifeBuoy },
  { href: '/admin/audit-logs', label: 'Audit logs', icon: ShieldAlert },
  { href: '/admin/settings', label: 'Platform settings', icon: Settings },
];

interface Screen {
  title: string;
  /** Parent screen. Set on pushed screens; these show a back button. */
  parent?: string;
  /** Back always goes to the parent, e.g. a submitted payment form must not reappear. */
  strictParent?: boolean;
  /** Hidden on full-screen flows that pin their own action bar at the bottom. */
  tabs: boolean;
  /** The landing page brings its own header. */
  bar: boolean;
}

const TITLES: Record<string, string> = {
  '/home': 'Biyahe ni Ray',
  '/adventures': 'Explore',
  '/my-bookings': 'My bookings',
  '/saved': 'Saved',
  '/profile': 'Profile',
  '/admin': 'Dashboard',
  '/admin/bookings': 'Bookings & payments',
  '/admin/adventures': 'Trips & departures',
  '/admin/coordinators': 'Joiner list',
  '/admin/notifications': 'Notifications',
};

function screenFor(path: string): Screen {
  if (path === '/') return { title: '', tabs: false, bar: false };
  if (TITLES[path]) return { title: TITLES[path], tabs: true, bar: true };

  const more = ADMIN_MORE.find((t) => t.href === path);
  if (more) return { title: more.label, tabs: true, bar: true };
  if (path.startsWith('/admin/adventures/') && path.endsWith('/edit')) return { title: 'Edit trip', parent: path.slice(0, -'/edit'.length), tabs: false, bar: true };
  if (path.startsWith('/admin/adventures/')) return { title: 'Trip details', parent: '/admin/adventures', tabs: false, bar: true };

  if (path === '/login') return { title: 'Log in', parent: '/', tabs: false, bar: true };
  if (path === '/register') return { title: 'Create account', parent: '/', tabs: false, bar: true };
  if (path === '/forgot-password' || path === '/reset-password') return { title: 'Reset password', parent: '/login', tabs: false, bar: true };

  if (path.startsWith('/adventures/')) return { title: 'Trip details', parent: '/adventures', tabs: false, bar: true };
  const booking = path.match(/^\/bookings\/([^/]+)(\/payment|\/prep)?$/);
  if (booking) {
    const [, id, step] = booking;
    if (!step) return { title: 'Booking', parent: '/my-bookings', strictParent: true, tabs: true, bar: true };
    return { title: step === '/payment' ? 'Payment' : 'Trip prep', parent: `/bookings/${id}`, strictParent: true, tabs: false, bar: true };
  }

  if (path === '/notifications') return { title: 'Notifications', parent: '/home', tabs: true, bar: true };
  if (path === '/settings') return { title: 'Settings', parent: '/profile', tabs: true, bar: true };
  if (path === '/support') return { title: 'Help & support', parent: '/profile', tabs: true, bar: true };
  return { title: 'Not found', parent: '/home', tabs: true, bar: true };
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Native-style frame for phones (≤768px): top app bar, bottom tab bar and screen transitions.
 * Everything here is `hidden phone:*`, so larger screens keep their own header and sidebar.
 */
export default function MobileShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const phone = usePhone();
  const screen = screenFor(pathname);
  const inAdmin = pathname.startsWith('/admin');

  // undefined until the stored profile has been read, so the wrong tabs never flash.
  const [user, setUser] = useState<{ id: string } | null | undefined>(undefined);
  useEffect(() => {
    const read = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('bnr-current-user') || 'null'));
      } catch {
        setUser(null);
      }
    };
    read();
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, [pathname]);

  const userId = user?.id;
  const onNotifications = pathname === '/notifications' || pathname === '/admin/notifications';
  const unread = useUnreadCount(userId, phone && !onNotifications);

  // Screen transitions: pushed screens slide in from the right, back from the left, tabs fade.
  const view = useRef<HTMLElement>(null);
  const trail = useRef<string[]>([]);
  const popped = useRef(false);
  useEffect(() => {
    const onPop = () => { popped.current = true; };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useIsoLayoutEffect(() => {
    const stack = trail.current;
    const previous = stack[stack.length - 1];
    if (previous === pathname) return;
    const back = popped.current;
    popped.current = false;
    if (back && stack[stack.length - 2] === pathname) stack.pop();
    else stack.push(pathname);

    if (!previous || !isPhone() || prefersReducedMotion()) return;
    const sideways = !!screenFor(pathname).parent || !!screenFor(previous).parent;
    const x = sideways ? (back ? -28 : 28) : 0;
    view.current?.animate(
      [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }],
      { duration: sideways ? 260 : 160, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    );
  }, [pathname]);

  const goBack = () => {
    const previous = trail.current[trail.current.length - 2];
    if (previous && (!screen.strictParent || previous === screen.parent)) router.back();
    else {
      popped.current = true; // animate as a step back
      router.replace(screen.parent!);
    }
  };

  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => setMoreOpen(false), [pathname]);

  const tabs = inAdmin ? ADMIN_TABS : user === undefined ? [] : user ? MEMBER_TABS : GUEST_TABS;
  const isActive = (href: string) =>
    href === pathname ||
    (href === '/my-bookings' && pathname.startsWith('/bookings/')) ||
    (href === '/profile' && (pathname === '/settings' || pathname === '/support'));
  const moreActive = ADMIN_MORE.some((t) => t.href === pathname);

  const tabClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 text-2xs ${active ? 'font-semibold text-forest' : 'font-medium text-muted'}`;
  const iconClass = (active: boolean) =>
    `grid h-7 w-14 place-items-center rounded-full transition-colors ${active ? 'bg-forest text-white' : ''}`;

  return (
    <div className="app" data-bar={screen.bar || undefined} data-tabs={screen.tabs || undefined}>
      {screen.bar && (
        <header className="app-topbar hidden phone:flex sticky top-0 z-40 items-center gap-1 bg-forest px-2 text-white">
          {screen.parent ? (
            <button type="button" onClick={goBack} aria-label="Back" className="grid h-11 w-11 shrink-0 place-items-center rounded-full">
              <ArrowLeft className="h-6 w-6" />
            </button>
          ) : pathname === '/home' ? (
            <span aria-hidden="true" className="ml-2 mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/40 bg-white/10">
              <span className="h-2.5 w-2.5 rotate-45 rounded-sm bg-moss" />
            </span>
          ) : (
            <span className="w-2" />
          )}
          <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold">{screen.title}</h1>
          {user && !onNotifications && screen.tabs && (
            <Link
              href={inAdmin ? '/admin/notifications' : '/notifications'}
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <Bell className="h-6 w-6" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay-deep px-1 text-2xs font-semibold leading-none tabular-nums">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>
          )}
        </header>
      )}

      <main ref={view} className="app-screen">{children}</main>

      {screen.tabs && (
        <nav aria-label="Main" className="app-tabbar hidden phone:flex fixed inset-x-0 bottom-0 z-40 border-t border-forest/10 bg-white">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  // Tapping the tab you are on scrolls to the top, as in native apps.
                  if (href !== pathname) return;
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={tabClass(active)}
              >
                <span className={iconClass(active)}><Icon className="h-[22px] w-[22px]" /></span>
                {label}
              </Link>
            );
          })}
          {inAdmin && (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className={tabClass(moreActive)}>
              <span className={iconClass(moreActive)}><MoreHorizontal className="h-[22px] w-[22px]" /></span>
              More
            </button>
          )}
        </nav>
      )}

      {inAdmin && (
        <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
          <ul className="-my-2 divide-y divide-forest/10 text-base font-medium">
            {[...ADMIN_MORE, { href: '/home', label: 'Back to site', icon: Home }].map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} onClick={() => setMoreOpen(false)} className="flex min-h-[52px] items-center gap-3.5">
                  <Icon className="h-5 w-5 text-muted" />
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/');
                }}
                className="flex min-h-[52px] w-full items-center gap-3.5 text-rose-700"
              >
                <LogOut className="h-5 w-5" />
                Sign out
              </button>
            </li>
          </ul>
        </Dialog>
      )}
    </div>
  );
}
