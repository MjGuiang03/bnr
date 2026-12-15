'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppAuth } from '@/hooks/useAppAuth';
import AppHeader from '@/components/AppHeader';
import AppSidebar from '@/components/AppSidebar';
import { Booking, Review } from '@/types';
import { getAllReviews, createReview, getBookingsByUser } from '@/lib/db';
import {
  Calendar,
  Users,
  Mountain,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ArrowRight,
  Compass,
  Award,
  Star,
  X,
  MessageSquare,
} from 'lucide-react';

export default function MyBookingsPage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history' | 'all'>('upcoming');

  // Summit Logbook modal state
  const [logbookBooking, setLogbookBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingLogbook, setSubmittingLogbook] = useState(false);

  const loadData = async (userId: string) => {
    try {
      const [apiBookings, localBookings, revList] = await Promise.all([
        fetch(`/api/bookings?userId=${userId}`).then((r) => r.json()).catch(() => []),
        getBookingsByUser(userId),
        getAllReviews(),
      ]);
      const mergedMap = new Map<string, Booking>();
      if (Array.isArray(apiBookings)) {
        apiBookings.forEach((b: Booking) => mergedMap.set(b.id, b));
      }
      localBookings.forEach((b) => mergedMap.set(b.id, { ...mergedMap.get(b.id), ...b }));
      setBookings(Array.from(mergedMap.values()));
      setReviews(revList);
    } catch {
      setError('Failed to load bookings.');
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    loadData(currentUser.id);
  }, [currentUser]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const isTripCompleted = (b: Booking) => {
    if (b.status === 'completed') return true;
    if (b.status === 'confirmed' && b.date) {
      return new Date(b.date) < startOfToday;
    }
    return false;
  };

  const upcomingBookings = bookings.filter(
    (b) => !isTripCompleted(b) && (b.status === 'confirmed' || b.status === 'pending')
  );
  const completedTrips = bookings.filter((b) => isTripCompleted(b));

  const displayed =
    activeTab === 'upcoming'
      ? upcomingBookings
      : activeTab === 'history'
      ? completedTrips
      : bookings;

  const getLogbookForBooking = (b: Booking): Review | undefined => {
    return reviews.find(
      (r) =>
        r.userId === currentUser?.id &&
        (r.bookingId === b.id ||
          (r.adventureId === b.adventureId && r.summitDate === b.date))
    );
  };

  const handleOpenLogbook = (e: React.MouseEvent, booking: Booking) => {
    e.preventDefault();
    e.stopPropagation();
    setLogbookBooking(booking);
    setRating(5);
    setComment('');
  };

  const handleSubmitLogbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !logbookBooking || !comment.trim()) return;

    setSubmittingLogbook(true);
    try {
      const newReview = await createReview({
        bookingId: logbookBooking.id,
        adventureId: logbookBooking.adventureId,
        adventureTitle: logbookBooking.adventureTitle,
        userId: currentUser.id,
        userName: currentUser.name,
        rating,
        comment: comment.trim(),
        summitDate: logbookBooking.date,
      });

      await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReview),
      }).catch(() => {});

      setReviews((prev) => [newReview, ...prev]);
      setLogbookBooking(null);
      setComment('');
    } finally {
      setSubmittingLogbook(false);
    }
  };

  const statusConfig: Record<
    string,
    { label: string; color: string; icon: any; iconColor: string }
  > = {
    confirmed: {
      label: 'Confirmed',
      color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
    },
    completed: {
      label: 'Completed',
      color: 'bg-[#d7dfc8] text-[#183a2b] border-[#183a2b]/25',
      icon: Award,
      iconColor: 'text-[#183a2b]',
    },
    pending: {
      label: 'Pending',
      color: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: Clock,
      iconColor: 'text-amber-500',
    },
    cancelled: {
      label: 'Cancelled',
      color: 'bg-rose-100 text-rose-800 border-rose-300',
      icon: XCircle,
      iconColor: 'text-rose-500',
    },
  };

  if (loading)
    return (
      <div className="min-h-screen bg-[#f4f0e6] flex items-center justify-center">
        <div className="text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-[#183a2b] mx-auto mb-3 animate-pulse">
            <Mountain className="w-6 h-6 text-[#d7dfc8]" />
          </div>
          <p className="text-sm font-semibold text-[#183a2b]">Loading...</p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-[#f4f0e6] flex flex-col font-manrope">
      <AppHeader
        currentUser={currentUser}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onLogout={logout}
      />

      <div className="flex flex-1">
        <AppSidebar
          currentUser={currentUser}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={logout}
        />

        <div className="flex-1 min-w-0">
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {/* Page Header */}
            <div className="bg-gradient-to-br from-[#183a2b] to-[#10271c] rounded-[28px] p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="absolute right-0 top-0 w-64 h-64 bg-gradient-to-bl from-[#d7dfc8]/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d7dfc8]/80">
                    Reservations &amp; Trip History
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1">
                    My Bookings
                  </h1>
                  <p className="mt-2 text-sm text-white/75">
                    {upcomingBookings.length} upcoming · {completedTrips.length} completed ·{' '}
                    {bookings.length} total
                  </p>
                </div>
                <Link
                  href="/adventures"
                  className="inline-flex items-center gap-2 rounded-full bg-[#d7dfc8] text-[#183a2b] px-5 py-2.5 text-xs font-bold hover:bg-white transition-all self-start sm:self-auto"
                >
                  <Compass className="w-4 h-4" /> Book New Trail
                </Link>
              </div>
            </div>

            {/* Tabs: Upcoming | Trip History | All */}
            <div className="flex flex-wrap gap-1 bg-white rounded-2xl p-1 border border-[#183a2b]/10 w-fit shadow-sm">
              {[
                { id: 'upcoming', label: `Upcoming (${upcomingBookings.length})` },
                { id: 'history', label: `Trip History (${completedTrips.length})` },
                { id: 'all', label: `All (${bookings.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                    activeTab === tab.id
                      ? 'bg-[#183a2b] text-white shadow-sm'
                      : 'text-[#667068] hover:text-[#183a2b]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Bookings List */}
            {loadingBookings ? (
              <div className="py-16 text-center text-sm text-[#667068]">
                Loading your bookings...
              </div>
            ) : displayed.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#183a2b]/10 p-14 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#183a2b]/8 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-7 h-7 text-[#183a2b]/40" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#183a2b]">
                  {activeTab === 'upcoming'
                    ? 'No upcoming bookings'
                    : activeTab === 'history'
                    ? 'No completed trips yet'
                    : 'No bookings yet'}
                </h3>
                <p className="text-xs text-[#667068] mt-2 max-w-xs mx-auto">
                  {activeTab === 'history'
                    ? 'Completed expeditions and your Summit Logbook entries will appear here.'
                    : 'Pick an open trail to start your next adventure.'}
                </p>
                <Link
                  href="/home"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#183a2b] text-white px-5 py-2.5 text-xs font-bold hover:bg-[#204937] transition-all"
                >
                  Discover Adventures
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {displayed.map((booking) => {
                  const completed = isTripCompleted(booking);
                  const displayStatus = completed ? 'completed' : booking.status;
                  const cfg = statusConfig[displayStatus] || statusConfig.confirmed;
                  const StatusIcon = cfg.icon;
                  const logbookEntry = completed ? getLogbookForBooking(booking) : undefined;

                  return (
                    <div
                      key={booking.id}
                      className="bg-white rounded-2xl border border-[#183a2b]/10 p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-[#183a2b]/25 transition-all space-y-4"
                    >
                      <Link href={`/bookings/${booking.id}`} className="group block">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <StatusIcon className={`w-4 h-4 shrink-0 ${cfg.iconColor}`} />
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cfg.color}`}
                              >
                                {cfg.label}
                              </span>
                              {!completed && booking.paymentStatus === 'payment_submitted' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                  Slip Under Review
                                </span>
                              )}
                              {!completed && booking.paymentStatus === 'verified' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Deposit Verified
                                </span>
                              )}
                              {!completed &&
                                (!booking.paymentStatus || booking.paymentStatus === 'unpaid') &&
                                booking.status !== 'cancelled' && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#c56a43]/10 text-[#c56a43] border border-[#c56a43]/20">
                                    Deposit Pending
                                  </span>
                                )}
                              <span className="text-[10px] text-[#667068] font-mono ml-auto">
                                #{booking.id.slice(0, 8)}
                              </span>
                            </div>

                            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#183a2b] leading-snug group-hover:text-[#285740] transition-colors">
                              {booking.adventureTitle}
                            </h3>

                            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[#667068]">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#c56a43]" />
                                {new Date(booking.date).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-[#183a2b]/60" />
                                {booking.participantCount} participant
                                {booking.participantCount > 1 ? 's' : ''}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#183a2b]/60" />
                                Booked{' '}
                                {new Date(booking.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100 shrink-0">
                            <div className="text-right">
                              <div className="text-[10px] uppercase font-bold text-[#667068]">
                                Total
                              </div>
                              <div className="font-display font-bold text-lg text-[#183a2b]">
                                ₱{booking.price ? booking.price.toLocaleString() : '2,500'}
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#183a2b] group-hover:translate-x-1 transition-transform mt-1">
                              Voucher <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>

                      {/* ── SUMMIT LOGBOOK SECTION (ONLY ON COMPLETED TRIPS) ── */}
                      {completed && (
                        <div className="pt-4 border-t border-[#183a2b]/10">
                          {logbookEntry ? (
                            <div className="rounded-2xl bg-[#f4f0e6]/70 border border-[#183a2b]/10 p-4 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] flex items-center gap-1.5">
                                  <Award className="w-3.5 h-3.5" /> Summit Logbook Entry
                                </span>
                                <div className="flex items-center gap-0.5 text-amber-500">
                                  {Array.from({ length: logbookEntry.rating }).map((_, i) => (
                                    <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                                  ))}
                                </div>
                              </div>
                              <p className="text-xs text-[#183a2b]/85 leading-relaxed">
                                &ldquo;{logbookEntry.comment}&rdquo;
                              </p>
                              <p className="text-[10px] text-[#667068]">
                                Logged on{' '}
                                {new Date(logbookEntry.createdAt).toLocaleDateString('en-PH', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#faf8f5] border border-[#183a2b]/10 p-4">
                              <div className="flex items-center gap-2.5 text-xs text-[#667068]">
                                <MessageSquare className="w-4 h-4 text-[#c56a43] shrink-0" />
                                <span>
                                  How was your climb? Share your feedback in the Summit Logbook.
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => handleOpenLogbook(e, booking)}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0"
                              >
                                <Award className="w-3.5 h-3.5 text-[#d7dfc8]" />
                                Write Logbook
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ── SUMMIT LOGBOOK MODAL ── */}
      {logbookBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLogbookBooking(null)}
        >
          <div
            className="bg-[#faf8f5] rounded-3xl border border-[#183a2b]/20 p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c56a43] block">
                  Summit Logbook
                </span>
                <h3 className="text-xl font-display font-bold text-[#183a2b]">
                  {logbookBooking.adventureTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLogbookBooking(null)}
                className="p-1.5 rounded-full bg-[#f4f0e6] hover:bg-[#183a2b]/10 text-[#183a2b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLogbook} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-2">
                  Rate Your Experience
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-[#183a2b]/75 block mb-1.5">
                  Trail Feedback *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Share how the trail, pace, and coordinator experience went..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full p-3.5 rounded-2xl border border-[#183a2b]/20 bg-white text-[#183a2b] focus:outline-none focus:ring-2 focus:ring-[#183a2b]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLogbookBooking(null)}
                  className="px-4 py-2 rounded-full border border-[#183a2b]/20 font-bold text-[#183a2b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingLogbook}
                  className="px-5 py-2 rounded-full bg-[#183a2b] hover:bg-[#10271c] text-white font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  {submittingLogbook ? 'Submitting...' : 'Submit Logbook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
