'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import { Bell, AlertTriangle, CreditCard, Calendar, MessageCircle, ArrowRight, Check } from 'lucide-react';
import { getAllNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/frontend/data/client';
import { Notification, NotificationType } from '@/shared/types';

const FILTERS: { id: 'all' | NotificationType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'booking', label: 'Bookings' },
  { id: 'payment', label: 'Payments' },
  { id: 'advisory', label: 'Trail advisories' },
  { id: 'coordinator', label: 'Guide notes' },
];

// One hue per type, all from the app palette.
const TYPE_META: Record<string, { label: string; icon: typeof Bell; tone: string }> = {
  booking: { label: 'Booking', icon: Calendar, tone: 'bg-forest/10 text-forest' },
  payment: { label: 'Payment', icon: CreditCard, tone: 'bg-clay/15 text-clay-deep' },
  advisory: { label: 'Trail advisory', icon: AlertTriangle, tone: 'bg-amber-100 text-amber-800' },
  coordinator: { label: 'Guide note', icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-800' },
};

function formatWhen(iso: string) {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
  if (mins < 60 * 24 * 7) return `${Math.round(mins / 1440)}d ago`;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

export default function NotificationsPage() {
  const { currentUser, loading: authLoading, logout } = useAppAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | NotificationType>('all');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await getAllNotifications(currentUser?.id);
      setNotifications(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && currentUser) {
      loadNotifications();
    }
  }, [authLoading, currentUser]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    try {
      await markAllNotificationsAsRead(currentUser.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = notifications.filter((n) => {
    if (filterType === 'all') return true;
    return n.type === filterType;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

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
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-semibold text-forest tracking-tight phone:hidden">Notifications</h1>
              <p className="text-xs text-muted mt-1 phone:mt-0 phone:text-sm">
                {unreadCount > 0 ? `${unreadCount} unread` : 'You’re all caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="shrink-0 inline-flex h-9 items-center gap-1.5 px-4 rounded-full border border-forest/20 bg-white hover:bg-forest/5 text-xs font-semibold text-forest transition-colors"
              >
                <Check className="w-3.5 h-3.5" /> Mark all as read
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="chip-row flex gap-1 overflow-x-auto bg-white p-1 rounded-full border border-forest/10 w-fit max-w-full">
            {FILTERS.map(({ id, label }) => {
              const count = id === 'all' ? notifications.length : notifications.filter((n) => n.type === id).length;
              return (
                <button
                  key={id}
                  onClick={() => setFilterType(id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    filterType === id ? 'bg-forest text-white' : 'text-muted hover:text-forest'
                  }`}
                >
                  {label}
                  <span className={`tabular-nums ${filterType === id ? 'text-white/60' : 'text-forest/40'}`}>{count}</span>
                </button>
              );
            })}
          </div>

          {/* List */}
          {loading ? (
            <div className="py-20 text-center text-xs font-semibold text-muted">Loading notifications…</div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-forest/10 px-6 py-14 text-center">
              <Bell className="w-10 h-10 text-forest/25 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-forest">No notifications</h3>
              <p className="text-xs text-muted mt-1">
                {filterType === 'all' ? 'Updates about your trips will show up here.' : 'Nothing in this category yet.'}
              </p>
              {filterType !== 'all' && (
                <button
                  onClick={() => setFilterType('all')}
                  className="mt-5 px-5 py-2.5 rounded-full bg-forest text-white text-xs font-semibold"
                >
                  Show all notifications
                </button>
              )}
            </div>
          ) : (
            <ul className="bleed bg-white rounded-2xl border border-forest/10 divide-y divide-forest/10 overflow-hidden">
              {filtered.map((item) => {
                const meta = TYPE_META[item.type] || TYPE_META.booking;
                const Icon = meta.icon;
                return (
                  <li key={item.id} className={`flex items-start gap-4 p-4 sm:p-5 phone:gap-3 phone:p-4 ${item.read ? '' : 'bg-moss-light/40'}`}>
                    <div className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${meta.tone}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className={`text-sm text-forest ${item.read ? 'font-medium' : 'font-semibold'}`}>
                          {item.title}
                        </h4>
                        <time className="text-xs text-muted shrink-0 tabular-nums" dateTime={item.createdAt}>
                          {formatWhen(item.createdAt)}
                        </time>
                      </div>
                      <p className="text-xs text-forest/75 leading-relaxed mt-1 phone:text-sm">{item.message}</p>
                      <div className="mt-3 flex items-center justify-between gap-3 phone:mt-1.5 phone:justify-end">
                        <span className="text-xs text-muted phone:hidden">{meta.label}</span>
                        <div className="flex items-center gap-2">
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item.id)}
                              className="h-8 px-3 rounded-full text-xs font-semibold text-muted hover:text-forest hover:bg-forest/5 transition-colors"
                            >
                              Mark as read
                            </button>
                          )}
                          {item.linkUrl && (
                            <Link
                              href={item.linkUrl}
                              onClick={() => !item.read && handleMarkAsRead(item.id)}
                              className="inline-flex h-8 items-center gap-1 px-3.5 rounded-full border border-forest/20 text-xs font-semibold text-forest hover:bg-forest/5 transition-colors"
                            >
                              View <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {!item.read && <span className="mt-1.5 w-2 h-2 rounded-full bg-clay shrink-0" aria-label="Unread" />}
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}
