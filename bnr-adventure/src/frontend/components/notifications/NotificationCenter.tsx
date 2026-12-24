'use client';

import { NotificationListSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

import { memo, useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, AlertTriangle, CreditCard, Calendar, MessageCircle, ArrowRight, Check, LifeBuoy, ShieldCheck } from 'lucide-react';
import { markNotificationAsRead, markAllNotificationsAsRead } from '@/frontend/data/client';
import { refreshRpc, useRpc } from '@/frontend/data/hooks';
import type { Notification, NotificationFilter } from '@/shared/types';
import { notificationsChanged } from '@/frontend/hooks/useUnreadCount';
import Pagination from '@/frontend/components/ui/Pagination';
import { ROWS_PER_PAGE } from '@/shared/config/pagination';

const FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'booking', label: 'Bookings' },
  { id: 'payment', label: 'Payments' },
  { id: 'advisory', label: 'Trail advisories' },
  { id: 'coordinator', label: 'Guide notes' },
  { id: 'support', label: 'Support' },
  { id: 'account', label: 'Account' },
];

// One hue per type, all from the app palette.
const TYPE_META: Record<string, { label: string; icon: typeof Bell; tone: string }> = {
  booking: { label: 'Booking', icon: Calendar, tone: 'bg-forest/10 text-forest' },
  payment: { label: 'Payment', icon: CreditCard, tone: 'bg-clay/15 text-clay-deep' },
  advisory: { label: 'Trail advisory', icon: AlertTriangle, tone: 'bg-amber-100 text-amber-800' },
  coordinator: { label: 'Guide note', icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-800' },
  support: { label: 'Support', icon: LifeBuoy, tone: 'bg-forest/10 text-forest' },
  account: { label: 'Account security', icon: ShieldCheck, tone: 'bg-clay/15 text-clay-deep' },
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

const NO_COUNTS: Record<NotificationFilter, number> = { all: 0, booking: 0, payment: 0, advisory: 0, coordinator: 0, support: 0, account: 0 };

/** One notification. Memoized, so marking one as read re-renders only that row. */
const NotificationItem = memo(function NotificationItem({ item, onRead }: { item: Notification; onRead: (id: string) => void }) {
  const meta = TYPE_META[item.type] || TYPE_META.booking;
  const Icon = meta.icon;
  return (
    <li className={`flex items-start gap-4 p-4 sm:p-5 phone:gap-3 phone:p-4 ${item.read ? '' : 'bg-moss-light/40'}`}>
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
                onClick={() => onRead(item.id)}
                className="h-8 px-3 rounded-full text-xs font-semibold text-muted hover:text-forest hover:bg-forest/5 transition-colors"
              >
                Mark as read
              </button>
            )}
            {item.linkUrl && (
              <Link
                href={item.linkUrl}
                onClick={() => !item.read && onRead(item.id)}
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
});

/**
 * Notification list with filters and read actions. Used by /notifications and /admin/notifications.
 * One page at a time from the server (listNotifications); `userId` only says the session is known.
 */
export default function NotificationCenter({
  userId,
  emptyText = 'Updates about your trips will show up here.',
}: {
  userId?: string;
  emptyText?: string;
}) {
  const [filterType, setFilterType] = useState<NotificationFilter>('all');
  // A new filter starts again at page 1.
  const [paging, setPaging] = useState({ key: filterType, page: 1 });
  const page = paging.key === filterType ? paging.page : 1;
  const listRef = useRef<HTMLUListElement>(null);

  const { data, isLoading, mutate } = useRpc(userId ? 'listNotifications' : null, [{ type: filterType, page }], { keepPreviousData: true });
  const loading = !data;
  // The last page stays on screen, dimmed, while the next one loads.
  const stale = isLoading && !!data;
  const rows = data?.rows ?? [];
  const counts = data?.counts ?? NO_COUNTS;
  const unreadCount = data?.unread ?? 0;

  // Read marks show at once and go back if the server refuses them.
  // Stable (mutate is stable), so the memoized rows do not re-render.
  const handleMarkAsRead = useCallback(
    async (id: string) => {
      try {
        await mutate(
          async (current) => {
            await markNotificationAsRead(id);
            return current;
          },
          {
            optimisticData: (current) => ({
              ...current!,
              unread: Math.max(0, current!.unread - (current!.rows.some((n) => n.id === id && !n.read) ? 1 : 0)),
              rows: current!.rows.map((n) => (n.id === id ? { ...n, read: true } : n)),
            }),
            rollbackOnError: true,
            populateCache: false,
            revalidate: false,
          }
        );
        notificationsChanged();
      } catch (e) {
        console.error(e);
      }
    },
    [mutate]
  );

  const handleMarkAllRead = async () => {
    if (!userId) return;
    try {
      await mutate(
        async (current) => {
          await markAllNotificationsAsRead();
          return current;
        },
        {
          optimisticData: (current) => ({ ...current!, unread: 0, rows: current!.rows.map((n) => ({ ...n, read: true })) }),
          rollbackOnError: true,
          populateCache: false,
          revalidate: false,
        }
      );
      notificationsChanged();
      // Other filters and pages in the cache still show unread rows.
      void refreshRpc('listNotifications');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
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
              const count = counts[id];
              // Only show categories that have something in them.
              if (id !== 'all' && count === 0 && filterType !== id) return null;
              return (
                <button
                  key={id}
                  onClick={() => setFilterType(id)}
                  aria-pressed={filterType === id}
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
            <NotificationListSkeleton />
          ) : rows.length === 0 ? (
            <div className="bg-white rounded-2xl border border-forest/10 px-6 py-14 text-center">
              <Bell className="w-10 h-10 text-forest/25 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-forest">No notifications</h3>
              <p className="text-xs text-muted mt-1">
                {filterType === 'all' ? emptyText : 'Nothing in this category yet.'}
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
            <ul
              ref={listRef}
              tabIndex={-1}
              aria-busy={stale}
              className={`bleed bg-white rounded-2xl border border-forest/10 divide-y divide-forest/10 overflow-hidden transition-opacity focus:outline-none ${stale ? 'opacity-60' : ''}`}
            >
              {rows.map((item) => (
                <NotificationItem key={item.id} item={item} onRead={handleMarkAsRead} />
              ))}
            </ul>
          )}
          {data && (
            <Pagination
              page={page}
              pageSize={ROWS_PER_PAGE}
              total={data.total}
              onPageChange={(p) => setPaging({ key: filterType, page: p })}
              listRef={listRef}
              noun="notifications"
            />
          )}
    </>
  );
}
