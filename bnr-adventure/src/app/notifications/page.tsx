'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Calendar,
  Sparkles,
  ExternalLink,
  Check,
  Clock,
  Compass
} from 'lucide-react';
import { getAllNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/lib/db';
import { Notification, NotificationType } from '@/types';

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
    <div className="min-h-screen bg-[#f4f0e6] font-manrope text-[#183a2b] flex flex-col">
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c56a43]">
                Inbox &amp; Alerts
              </p>
              <h1 className="font-display text-3xl font-bold text-[#183a2b] tracking-tight mt-1">
                Notifications &amp; Advisories
              </h1>
              <p className="text-xs text-[#667068] mt-1">
                Stay updated on expedition slot confirmations, weather advisories, and guide meetup logistics.
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#183a2b]/20 bg-white hover:bg-[#183a2b]/5 text-xs font-bold uppercase tracking-wider text-[#183a2b] transition-all shadow-sm self-start sm:self-auto"
              >
                <Check className="w-3.5 h-3.5" /> Mark All as Read
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1 bg-white p-1 rounded-2xl border border-[#183a2b]/10 shadow-sm w-fit">
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'advisory', label: 'Weather & Trail' },
              { id: 'payment', label: 'Payments' },
              { id: 'booking', label: 'Bookings' },
              { id: 'coordinator', label: 'Guide Notes' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setFilterType(id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                  filterType === id
                    ? 'bg-[#183a2b] text-white shadow-sm'
                    : 'text-[#667068] hover:text-[#183a2b]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          {loading ? (
            <div className="py-20 text-center text-xs font-semibold text-[#667068]">
              Loading your inbox...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#183a2b]/10 p-16 text-center shadow-sm">
              <Bell className="w-12 h-12 text-[#183a2b]/30 mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold text-[#183a2b]">Your Inbox is Clear</h3>
              <p className="text-xs text-[#667068] mt-1 mb-6">
                You have no notifications matching this category.
              </p>
              <Link
                href="/adventures"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183a2b] text-white text-xs font-bold uppercase tracking-wider"
              >
                <Compass className="w-4 h-4 text-[#d7dfc8]" />
                Explore Available Trails
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => {
                const isAdvisory = item.type === 'advisory';
                const isPayment = item.type === 'payment';
                const isCoordinator = item.type === 'coordinator';

                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl border p-5 sm:p-6 transition-all ${
                      !item.read
                        ? 'bg-white border-[#183a2b]/25 shadow-md'
                        : 'bg-white/70 border-[#183a2b]/10 shadow-sm opacity-85'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          isAdvisory
                            ? 'bg-amber-100 text-amber-800'
                            : isPayment
                            ? 'bg-blue-100 text-blue-800'
                            : isCoordinator
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#183a2b]/10 text-[#183a2b]'
                        }`}
                      >
                        {isAdvisory ? (
                          <AlertTriangle className="w-5 h-5" />
                        ) : isPayment ? (
                          <CreditCard className="w-5 h-5" />
                        ) : isCoordinator ? (
                          <Sparkles className="w-5 h-5" />
                        ) : (
                          <Calendar className="w-5 h-5" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${
                              isAdvisory
                                ? 'bg-amber-100 text-amber-800'
                                : isPayment
                                ? 'bg-blue-100 text-blue-800'
                                : isCoordinator
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#183a2b]/10 text-[#183a2b]'
                            }`}
                          >
                            {item.type}
                          </span>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-[#c56a43]" title="Unread" />
                          )}
                          <span className="text-[10px] text-[#667068] ml-auto">
                            {new Date(item.createdAt).toLocaleDateString('en-PH', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <h4 className="font-display text-base font-bold text-[#183a2b] mb-1">
                          {item.title}
                        </h4>
                        <p className="text-xs text-[#183a2b]/80 leading-relaxed mb-3">
                          {item.message}
                        </p>

                        <div className="flex items-center gap-3">
                          {item.linkUrl && (
                            <Link
                              href={item.linkUrl}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#183a2b] hover:text-[#c56a43] transition-colors"
                            >
                              <span>View Details</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}

                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item.id)}
                              className="text-[11px] font-semibold text-[#667068] hover:text-[#183a2b] transition-colors"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
