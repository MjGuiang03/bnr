'use client';

import { useState, useEffect } from 'react';
import Dialog from '@/frontend/components/ui/Dialog';
import Link from 'next/link';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import { Booking, Review } from '@/shared/types';
import { getAllReviews, createReview, getBookingsByUser } from '@/frontend/data/client';
import {
  Calendar,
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

import { reviewFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { USE_DATABASE } from '@/shared/config/features';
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
  const [reviewError, setReviewError] = useState<string | null>(null);
  const v = useFormValidation(reviewFormSchema, { rating, comment });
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
    setReviewError(null);
    v.reset();
  };

  const handleSubmitLogbook = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    if (!currentUser || !logbookBooking || !v.submit()) return;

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

      if (!USE_DATABASE) {
        // Browser-storage mode only: let the server's in-memory copy know. In database mode the
        // review above is already saved, and posting it again would create a duplicate.
        await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReview),
        }).catch(() => {});
      }

      setReviews((prev) => [newReview, ...prev]);
      setLogbookBooking(null);
      setComment('');
      v.reset();
    } catch (err) {
      console.error(err);
      setReviewError(ruleOrFriendlyError(err, 'We couldn’t save your review. Try again.'));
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
      color: 'bg-moss text-forest border-forest/25',
      icon: Award,
      iconColor: 'text-forest',
    },
    pending: {
      label: 'Pending',
      color: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: Clock,
      iconColor: 'text-amber-500',
    },
    under_review: {
      label: 'Payment under review',
      color: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: Clock,
      iconColor: 'text-amber-500',
    },
    awaiting_deposit: {
      label: 'Awaiting deposit',
      color: 'bg-clay/10 text-clay border-clay/30',
      icon: Clock,
      iconColor: 'text-clay',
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
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <div className="text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-forest mx-auto mb-3">
            <Mountain className="w-6 h-6 text-moss" />
          </div>
          <p className="text-sm font-semibold text-forest">Loading</p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-sand flex flex-col font-manrope">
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
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 phone:px-4 phone:py-4 phone:space-y-6">
            {/* Bookings still waiting on payment proof */}
            {bookings
              .filter((b) => b.status !== 'cancelled' && b.status !== 'completed' && (!b.paymentStatus || b.paymentStatus === 'unpaid' || (b.paymentStatus as string) === 'rejected'))
              .map((b) => (
                <div key={`pay-${b.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-clay/10 border border-clay/30">
                  <p className="text-sm text-forest">
                    <strong>{(b.paymentStatus as string) === 'rejected' ? 'Payment needs a new receipt' : 'Finish payment'}</strong> for {b.adventureTitle}
                    {' '}to keep your slot.
                  </p>
                  <Link
                    href={`/bookings/${b.id}/payment`}
                    className="shrink-0 inline-flex items-center justify-center rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-deep"
                  >
                    {(b.paymentStatus as string) === 'rejected' ? 'Upload new receipt' : 'Pay now'}
                  </Link>
                </div>
              ))}

            {/* Page Header */}
            <div className="bg-forest rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden phone:hidden">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-moss/80">
                    Reservations &amp; Trip History
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1">
                    My bookings
                  </h1>
                  <p className="mt-2 text-sm text-white/75">
                    {upcomingBookings.length} upcoming · {completedTrips.length} completed ·{' '}
                    {bookings.length} total
                  </p>
                </div>
                <Link
                  href="/adventures"
                  className="inline-flex items-center gap-2 rounded-full bg-moss text-forest px-5 py-2.5 text-xs font-semibold hover:bg-white transition-colors self-start sm:self-auto"
                >
                  <Compass className="w-4 h-4" /> Book New Trail
                </Link>
              </div>
            </div>

            {/* Tabs: Upcoming | Trip History | All */}
            <div className="flex flex-wrap gap-1 bg-white rounded-2xl p-1 border border-forest/10 w-fit shadow-sm phone:grid phone:w-full phone:grid-cols-3">
              {[
                { id: 'upcoming', label: `Upcoming (${upcomingBookings.length})` },
                { id: 'history', label: `Trip History (${completedTrips.length})` },
                { id: 'all', label: `All (${bookings.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-5 py-2 phone:px-1 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-muted hover:text-forest'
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
              <div className="py-16 text-center text-sm text-muted">
                Loading your bookings...
              </div>
            ) : displayed.length === 0 ? (
              <div className="bg-white rounded-2xl border border-forest/10 p-14 phone:px-6 phone:py-10 text-center shadow-sm">
                <div className="w-14 h-14 rounded-full bg-forest/8 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-7 h-7 text-forest/40" />
                </div>
                <h3 className="font-display text-xl font-semibold text-forest">
                  {activeTab === 'upcoming'
                    ? 'No upcoming bookings'
                    : activeTab === 'history'
                    ? 'No completed trips yet'
                    : 'No bookings yet'}
                </h3>
                <p className="text-xs text-muted mt-2 max-w-xs mx-auto">
                  {activeTab === 'history'
                    ? 'Completed expeditions and your Summit Logbook entries will appear here.'
                    : 'Pick an open trail to start your next adventure.'}
                </p>
                <Link
                  href="/home"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest text-white px-5 py-2.5 text-xs font-semibold hover:bg-forest-light transition-colors"
                >
                  Discover adventures
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {displayed.map((booking) => {
                  const completed = isTripCompleted(booking);
                  // One status per booking: payment state decides it until the trip is confirmed.
                  const displayStatus = completed
                    ? 'completed'
                    : booking.status === 'cancelled'
                    ? 'cancelled'
                    : booking.status === 'confirmed' || booking.paymentStatus === 'verified'
                    ? 'confirmed'
                    : booking.paymentStatus === 'payment_submitted'
                    ? 'under_review'
                    : 'awaiting_deposit';
                  const cfg = statusConfig[displayStatus] || statusConfig.confirmed;
                  const logbookEntry = completed ? getLogbookForBooking(booking) : undefined;

                  return (
                    <div
                      key={booking.id}
                      className="bg-white rounded-2xl border border-forest/10 p-5 sm:p-6 phone:p-4 shadow-sm hover:border-forest/25 transition-colors space-y-4"
                    >
                      <Link href={`/bookings/${booking.id}`} className="group flex items-start gap-4 sm:gap-5">
                        {/* Date tile: the trip date is the main anchor of each row */}
                        <div className="w-14 sm:w-16 shrink-0 rounded-xl bg-sand border border-forest/10 py-2 text-center">
                          <div className="text-2xs font-semibold text-clay">
                            {new Date(booking.date).toLocaleDateString('en-US', { month: 'short' })}
                          </div>
                          <div className="font-display text-2xl font-semibold text-forest leading-none tabular-nums mt-0.5">
                            {new Date(booking.date).getDate()}
                          </div>
                          <div className="text-2xs text-muted mt-1">
                            {new Date(booking.date).toLocaleDateString('en-US', { weekday: 'short' })}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 phone:flex-col-reverse phone:gap-1.5">
                            <h3 className="font-display text-lg sm:text-xl font-semibold text-forest leading-snug group-hover:text-forest-light transition-colors">
                              {booking.adventureTitle}
                            </h3>
                            <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.color}`}>
                              {cfg.label}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-muted">
                            {booking.participantCount} participant{booking.participantCount > 1 ? 's' : ''}
                            <span className="mx-1.5 text-forest/30" aria-hidden="true">·</span>
                            Booked{' '}
                            {new Date(booking.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            <span className="mx-1.5 text-forest/30" aria-hidden="true">·</span>
                            <span className="font-mono whitespace-nowrap">#{booking.id.slice(0, 8)}</span>
                          </p>

                          <div className="mt-4 pt-3 phone:mt-3 border-t border-forest/10 flex items-end justify-between gap-3">
                            <div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="font-display text-lg font-semibold text-forest tabular-nums">
                                  ₱{booking.price ? booking.price.toLocaleString() : '2,500'}
                                </span>
                                <span className="text-xs text-muted">total</span>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest">
                              {displayStatus === 'confirmed' || displayStatus === 'completed' ? 'View voucher' : 'View booking'}{' '}
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      </Link>

                      {/* ── SUMMIT LOGBOOK SECTION (ONLY ON COMPLETED TRIPS) ── */}
                      {completed && (
                        <div className="pt-4 border-t border-forest/10">
                          {logbookEntry ? (
                            <div className="rounded-2xl bg-sand/70 border border-forest/10 p-4 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-clay flex items-center gap-1.5">
                                  <Award className="w-3.5 h-3.5" /> Summit Logbook Entry
                                </span>
                                <div className="flex items-center gap-0.5 text-amber-500">
                                  {Array.from({ length: logbookEntry.rating }).map((_, i) => (
                                    <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                                  ))}
                                </div>
                              </div>
                              <p className="text-xs text-forest/85 leading-relaxed">
                                &ldquo;{logbookEntry.comment}&rdquo;
                              </p>
                              <p className="text-xs text-muted">
                                Logged on{' '}
                                {new Date(logbookEntry.createdAt).toLocaleDateString('en-PH', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-sand-light border border-forest/10 p-4">
                              <div className="flex items-center gap-2.5 text-xs text-muted">
                                <MessageSquare className="w-4 h-4 text-clay shrink-0" />
                                <span>
                                  How was your climb? Share your feedback in the Summit Logbook.
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => handleOpenLogbook(e, booking)}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-semibold transition-colors shrink-0"
                              >
                                <Award className="w-3.5 h-3.5 text-moss" />
                                Write logbook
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
      <Dialog
        open={!!logbookBooking}
        onClose={() => setLogbookBooking(null)}
        title={logbookBooking ? `Review: ${logbookBooking.adventureTitle}` : ''}
        dismissible={!comment.trim()}
      >
            <form onSubmit={handleSubmitLogbook} noValidate className="space-y-4 text-sm">
              {reviewError && (
                <p role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">{reviewError}</p>
              )}
              <div>
                <label className="font-semibold text-forest/75 block mb-2">
                  Rate your experience
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} star${star > 1 ? 's' : ''}`}
                      aria-pressed={star <= rating}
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
                <label htmlFor="review-comment" className="font-semibold text-forest block mb-1.5">
                  Your feedback
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  required
                  placeholder="Share how the trail, pace, and coordinator experience went..."
                  value={comment}
                  maxLength={1000}
                  {...v.field('comment')}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full p-3.5 rounded-2xl border border-forest/20 bg-white text-forest focus:outline-none focus:ring-2 focus:ring-forest"
                />
                <FieldError {...v.errorProps('comment')} />
              </div>

              <div className="sheet-actions flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLogbookBooking(null)}
                  className="px-4 py-2 rounded-full border border-forest/20 font-semibold text-forest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingLogbook}
                  className="px-5 py-2 rounded-full bg-forest hover:bg-forest-deep text-white font-semibold disabled:opacity-50"
                >
                  {submittingLogbook ? 'Submitting...' : 'Submit review'}
                </button>
              </div>
            </form>
      </Dialog>
    </div>
  );
}
