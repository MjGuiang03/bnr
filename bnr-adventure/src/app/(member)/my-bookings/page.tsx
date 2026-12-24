'use client';

import { MyBookingsSkeleton, BookingCardsSkeleton } from '@/frontend/components/skeletons/MemberSkeletons';

import { useState, useEffect } from 'react';
import Dialog from '@/frontend/components/ui/Dialog';
import SuccessDialog from '@/frontend/components/ui/SuccessDialog';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppAuth } from '@/frontend/hooks/useAppAuth';
import AppHeader from '@/frontend/components/layout/AppHeader';
import AppSidebar from '@/frontend/components/layout/AppSidebar';
import { Adventure, Booking, DepartureBatch, Review } from '@/shared/types';
import { getAllReviews, createReview, getBookingsByUser, getAllAdventures, getDepartureBatchById } from '@/frontend/data/client';
import { holdsSeats } from '@/shared/lib/seats';
import {
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Compass,
  Award,
  Star,
  MessageSquare,
  Wallet,
  ShieldCheck,
  Signature,
  Backpack,
  UserCheck,
  ChevronDown,
} from 'lucide-react';

import PaymentForm from '@/frontend/components/bookings/PaymentForm';
import { BOOKING_STEPS } from '@/frontend/components/bookings/BookingStepper';
import { reviewFormSchema } from '@/shared/validation';
import { useFormValidation } from '@/frontend/hooks/useFormValidation';
import FieldError from '@/frontend/components/ui/FieldError';
import { ruleOrFriendlyError } from '@/frontend/lib/friendlyError';
import { USE_DATABASE } from '@/shared/config/features';
import { isTripPast, isTripToday, todayPH, tripDay } from '@/shared/lib/tripDate';

/** A trip date shown in Manila time; noon UTC keeps the calendar day fixed. */
const tripDateParts = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${tripDay(date)}T12:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'Asia/Manila' });

/** Whole days from today (Manila) to the trip day. */
const daysUntil = (date: string) =>
  Math.round((Date.parse(`${tripDay(date)}T00:00:00Z`) - Date.parse(`${todayPH()}T00:00:00Z`)) / 86_400_000);

const countdownLabel = (date: string) => {
  const d = daysUntil(date);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  return `In ${d} days`;
};

const FALLBACK_COVER = 'https://images.unsplash.com/photo-1658296742588-df6218e30675?w=1200';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-white';
const primaryBtn = `inline-flex items-center justify-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-forest-deep ${focusRing}`;
const secondaryBtn = `inline-flex items-center justify-center gap-1.5 rounded-full border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest transition-colors hover:border-forest/40 hover:bg-forest/5 ${focusRing}`;

const priceOf = (b: Booking) => `₱${b.price ? b.price.toLocaleString() : '2,500'}`;
const joinersOf = (b: Booking) => `${b.participantCount} joiner${b.participantCount > 1 ? 's' : ''}`;

type Scope = 'upcoming' | 'past' | 'cancelled';
const SCOPES: { id: Scope; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

/**
 * Where a booking is in the booking steps (Trip details → Payment → Verification).
 * `step` is the step in progress: 1 payment, 2 verification, 3 means all three are done.
 */
/** Seats left on a departure, for a booking that holds none yet. */
type Room = { left: number; closed: boolean };
type Progress = {
  step: 1 | 2 | 3;
  rejected: boolean;
  /** Unpaid, and its departure no longer fits it: other joiners paid first (ADR-029). */
  noRoom: Room | null;
};
const progressOf = (b: Booking, noRoom: Room | null = null): Progress => {
  if (b.status === 'confirmed' || b.status === 'completed' || b.paymentStatus === 'verified') return { step: 3, rejected: false, noRoom: null };
  if (b.paymentStatus === 'payment_submitted') return { step: 2, rejected: false, noRoom: null };
  return { step: 1, rejected: (b.paymentStatus as string) === 'rejected', noRoom };
};
/** Why an unpaid booking can't be paid for, as the payment modal words it. */
const noRoomText = (r: Room, count: number) =>
  r.closed
    ? 'This departure is closed.'
    : r.left === 0
    ? 'This departure filled up: other joiners paid first.'
    : `Only ${r.left} seat${r.left === 1 ? '' : 's'} left, but this booking is for ${count}.`;

/** A link to another page, or a button that opens a modal here. */
type RowAction = { label: string; primary?: boolean } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

function ActionControl({ action, className = '' }: { action: RowAction; className?: string }) {
  const cls = `${action.primary ? primaryBtn : secondaryBtn} ${className}`;
  return action.onClick ? (
    <button type="button" onClick={action.onClick} className={cls}>
      {action.label}
    </button>
  ) : (
    <Link href={action.href!} className={cls}>
      {action.label}
    </Link>
  );
}

export default function MyBookingsPage() {
  const { currentUser, loading, logout } = useAppAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [adventures, setAdventures] = useState<Map<string, Adventure>>(new Map());
  // Departures of unpaid bookings, to tell when one filled up before the traveler paid.
  const [departures, setDepartures] = useState<Map<string, DepartureBatch>>(new Map());
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [scope, setScope] = useState<Scope>('upcoming');
  // The row whose details are open. `undefined` until the first load picks the next trip.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  // Booking whose payment modal is open.
  const [payBooking, setPayBooking] = useState<Booking | null>(null);

  // Summit Logbook modal state
  const [logbookBooking, setLogbookBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const v = useFormValidation(reviewFormSchema, { rating, comment });
  const [submittingLogbook, setSubmittingLogbook] = useState(false);
  // The review just posted; opens the thank-you dialog.
  const [postedReview, setPostedReview] = useState<Review | null>(null);
  const router = useRouter();

  const loadData = async (userId: string) => {
    try {
      const [apiBookings, localBookings, revList, advList] = await Promise.all([
        fetch(`/api/bookings?userId=${userId}`).then((r) => r.json()).catch(() => []),
        getBookingsByUser(userId),
        getAllReviews(),
        // Photos and places only; the page still works without them.
        getAllAdventures(false).catch(() => [] as Adventure[]),
      ]);
      const mergedMap = new Map<string, Booking>();
      if (Array.isArray(apiBookings)) {
        apiBookings.forEach((b: Booking) => mergedMap.set(b.id, b));
      }
      localBookings.forEach((b) => mergedMap.set(b.id, { ...mergedMap.get(b.id), ...b }));
      const merged = Array.from(mergedMap.values());
      // Unpaid bookings hold no seats (ADR-029): check their departures still have room.
      const unpaidOn = Array.from(
        new Set(merged.filter((b) => b.batchId && b.status !== 'cancelled' && !holdsSeats(b)).map((b) => b.batchId!))
      );
      const deps = await Promise.all(unpaidOn.map((id) => getDepartureBatchById(id).catch(() => null)));
      setDepartures(new Map(deps.filter((d): d is DepartureBatch => !!d).map((d) => [d.id, d])));
      setBookings(merged);
      setReviews(revList);
      setAdventures(new Map(advList.map((a) => [a.id, a])));
    } catch {
      setError('We couldn’t load your bookings. Check your connection and refresh the page.');
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    loadData(currentUser.id);
  }, [currentUser]);

  // A trip moves to history once its day has ended in the Philippines.
  const isTripCompleted = (b: Booking) => {
    if (b.status === 'completed') return true;
    return b.status === 'confirmed' && isTripPast(b.date);
  };

  // Soonest first, so the next trip leads.
  const upcoming = bookings
    .filter((b) => !isTripCompleted(b) && (b.status === 'confirmed' || b.status === 'pending'))
    .sort((a, b) => tripDay(a.date).localeCompare(tripDay(b.date)));
  // Most recent first.
  const past = bookings
    .filter((b) => isTripCompleted(b))
    .sort((a, b) => tripDay(b.date).localeCompare(tripDay(a.date)));
  const cancelled = bookings
    .filter((b) => b.status === 'cancelled' && !isTripCompleted(b))
    .sort((a, b) => tripDay(b.date).localeCompare(tripDay(a.date)));
  const lists: Record<Scope, Booking[]> = { upcoming, past, cancelled };

  /** The room on an unpaid booking's departure, when too little is left for it. Unknown counts as enough. */
  const noRoomFor = (b: Booking): Room | null => {
    if (!b.batchId || holdsSeats(b)) return null;
    const d = departures.get(b.batchId);
    if (!d) return null;
    const room = { left: Math.max(0, d.maxCapacity - (d.bookedSlots || 0)), closed: d.status === 'cancelled' || d.status === 'completed' };
    return room.closed || room.left < b.participantCount ? room : null;
  };
  const progress = (b: Booking) => progressOf(b, noRoomFor(b));
  const rows = lists[scope];

  const getLogbookForBooking = (b: Booking): Review | undefined => {
    return reviews.find(
      (r) =>
        r.userId === currentUser?.id &&
        (r.bookingId === b.id ||
          (r.adventureId === b.adventureId && r.summitDate === b.date))
    );
  };

  // First load: open the next trip; with nothing upcoming, start on past trips.
  useEffect(() => {
    if (loadingBookings || openId !== undefined) return;
    if (!upcoming.length && past.length) setScope('past');
    setOpenId(upcoming[0]?.id ?? null);
  }, [loadingBookings]); // eslint-disable-line react-hooks/exhaustive-deps

  const changeScope = (next: Scope) => {
    setScope(next);
    // Keep an open row only if it is still listed; upcoming opens the next trip again.
    if (!lists[next].some((b) => b.id === openId)) setOpenId(next === 'upcoming' ? upcoming[0]?.id ?? null : null);
  };

  const handleOpenLogbook = (booking: Booking) => {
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
      setPostedReview(newReview);
      setComment('');
      v.reset();
    } catch (err) {
      console.error(err);
      setReviewError(ruleOrFriendlyError(err, 'We couldn’t save your review. Try again.'));
    } finally {
      setSubmittingLogbook(false);
    }
  };

  /** The one action a row offers, by what the traveler owes next. */
  const actionFor = (b: Booking, kind: Scope): RowAction | null => {
    if (kind === 'cancelled') return null;
    if (kind === 'past') return getLogbookForBooking(b) ? null : { label: 'Write logbook', onClick: () => handleOpenLogbook(b) };
    const p = progress(b);
    if (p.noRoom) return { label: 'See other dates', href: `/adventures/${b.adventureId}`, primary: true };
    if (p.step === 1) return { label: p.rejected ? 'Upload new receipt' : 'Pay deposit', onClick: () => setPayBooking(b), primary: true };
    if (p.step === 3 && !b.waiverSigned) return { label: 'Sign waiver', href: `/bookings/${b.id}/prep`, primary: true };
    return { label: p.step === 3 ? 'View voucher' : 'View booking', href: `/bookings/${b.id}` };
  };

  // The finding for the listed scope, under the title.
  const filledUp = upcoming.filter((b) => progress(b).noRoom).length;
  const needPayment = upcoming.filter((b) => progress(b).step === 1 && !progress(b).noRoom).length;
  const inReview = upcoming.filter((b) => progress(b).step === 2).length;
  const noLogbook = past.filter((b) => !getLogbookForBooking(b)).length;
  const finding =
    scope === 'upcoming'
      ? filledUp
        ? {
            text:
              filledUp === 1
                ? '1 trip no longer has enough seats for your booking. Don’t send money for it.'
                : `${filledUp} trips no longer have enough seats for your bookings. Don’t send money for those.`,
            tone: 'text-rose-700',
          }
        : needPayment
        ? { text: `${needPayment} still ${needPayment === 1 ? 'needs' : 'need'} payment. Seats go to joiners who pay first.`, tone: 'text-clay-deep' }
        : inReview
        ? { text: `${inReview} receipt${inReview === 1 ? '' : 's'} in review. Your seats are held meanwhile.`, tone: 'text-muted' }
        : upcoming.length
        ? { text: 'All paid. Your seats are held.', tone: 'text-emerald-700' }
        : null
      : scope === 'past'
      ? noLogbook
        ? { text: `${noLogbook} without a Summit Logbook entry yet.`, tone: 'text-muted' }
        : null
      : null;

  if (loading) return <MyBookingsSkeleton />;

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
          <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 phone:px-4 phone:py-4">
            {/* Title and shared controls in one row; the finding under the title. */}
            <header className="grid gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              {/* Phones show the title in the app bar. */}
              <h1 className="font-display text-3xl font-semibold tracking-tight text-forest phone:hidden">My bookings</h1>
              <div className="flex flex-wrap items-center gap-3 md:row-span-2 md:justify-end">
                {bookings.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Show bookings"
                    className="inline-flex rounded-full bg-forest/[0.06] p-1 phone:flex phone:w-full"
                  >
                    {SCOPES.map((s) => {
                      const count = lists[s.id].length;
                      const active = scope === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-controls="booking-rows"
                          onClick={() => changeScope(s.id)}
                          className={`tap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors phone:flex-1 phone:px-2 ${focusRing} ${
                            active ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-forest'
                          }`}
                        >
                          {s.label} <span className="tabular-nums font-medium text-muted">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <Link href="/adventures" className={`${secondaryBtn} phone:hidden`}>
                  <Compass className="h-4 w-4" aria-hidden="true" /> Find a trip
                </Link>
              </div>
              {!loadingBookings && finding && (
                <p className={`text-pretty text-sm ${finding.tone}`} aria-live="polite">
                  {finding.text}
                </p>
              )}
            </header>

            {error && (
              <div role="alert" className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}

            <div className="mt-6 phone:mt-4">
              {loadingBookings ? (
                <BookingCardsSkeleton />
              ) : bookings.length === 0 ? (
                /* ── First visit: nothing booked ── */
                <section className="rounded-2xl border border-forest/10 bg-white px-6 py-14 text-center shadow-sm phone:py-10">
                  <Compass className="mx-auto h-8 w-8 text-forest/40" aria-hidden="true" />
                  <h2 className="mt-4 font-display text-xl font-semibold text-forest">No trips booked yet</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                    Pick a departure on an open trail. Each booking shows up here with its steps: trip details, payment and
                    verification.
                  </p>
                  <Link href="/adventures" className={`${primaryBtn} mt-6 px-5 py-2.5`}>
                    Find a trip
                  </Link>
                </section>
              ) : rows.length === 0 ? (
                /* ── This scope is empty: offer the way back ── */
                <section className="flex flex-col gap-4 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between phone:p-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-forest">
                      {scope === 'upcoming' ? 'Nothing on the calendar' : scope === 'past' ? 'No past trips yet' : 'No cancelled bookings'}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {scope === 'upcoming' ? 'Book a departure and its steps show up here.' : 'Your other bookings are under the other tabs.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {scope === 'upcoming' ? (
                      <Link href="/adventures" className={`${primaryBtn} px-5 py-2.5`}>
                        <Compass className="h-4 w-4" aria-hidden="true" /> Find a trip
                      </Link>
                    ) : null}
                    {SCOPES.filter((s) => s.id !== scope && lists[s.id].length).map((s) => (
                      <button key={s.id} type="button" onClick={() => changeScope(s.id)} className={`${secondaryBtn} px-5 py-2.5`}>
                        Show {s.label.toLowerCase()} ({lists[s.id].length})
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                <ul
                  id="booking-rows"
                  className="divide-y divide-forest/10 overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-sm"
                >
                  {rows.map((b) => (
                    <BookingRow
                      key={b.id}
                      booking={b}
                      kind={scope}
                      adventure={adventures.get(b.adventureId)}
                      open={openId === b.id}
                      progress={progress(b)}
                      onToggle={() => setOpenId((cur) => (cur === b.id ? null : b.id))}
                      action={actionFor(b, scope)}
                      logbook={scope === 'past' ? getLogbookForBooking(b) : undefined}
                      onPay={() => setPayBooking(b)}
                      onWriteLogbook={() => handleOpenLogbook(b)}
                    />
                  ))}
                </ul>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* ── PAYMENT MODAL (step 2 of booking) ── */}
      <Dialog
        open={!!payBooking}
        onClose={() => setPayBooking(null)}
        title={payBooking ? `Pay for ${payBooking.adventureTitle}` : ''}
        description={
          payBooking
            ? `${adventures.get(payBooking.adventureId)?.location ? `${adventures.get(payBooking.adventureId)!.location} · ` : ''}${priceOf(payBooking)} total`
            : undefined
        }
        size="md"
        dismissible={false}
        blurBackdrop
        hideScrollbar
      >
        {payBooking && (
          <PaymentForm
            key={payBooking.id}
            booking={payBooking}
            onSubmitted={() => currentUser && loadData(currentUser.id)}
            onDone={() => setPayBooking(null)}
          />
        )}
      </Dialog>

      {/* ── SUMMIT LOGBOOK MODAL ── */}
      <SuccessDialog
        open={!!postedReview}
        onClose={() => setPostedReview(null)}
        title="Thanks for your review!"
        message={
          <>
            We got your Summit Logbook entry for <strong>{postedReview?.adventureTitle}</strong>. Our team reads every one
            and uses it to improve our trips.
          </>
        }
        details={
          postedReview
            ? [{ label: 'Your rating', value: <span aria-label={`${postedReview.rating} out of 5`}>{'★'.repeat(postedReview.rating)}<span className="text-forest/25">{'★'.repeat(5 - postedReview.rating)}</span></span> }]
            : undefined
        }
        primary={{ label: 'Done', onClick: () => setPostedReview(null) }}
        secondary={{ label: 'Find your next trip', onClick: () => router.push('/adventures') }}
      />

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
                <p className="mt-1.5 text-xs text-muted">Only the BNR team sees this. It helps us improve our trips.</p>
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

/* ── One booking: a summary row that opens its details below itself ───────────── */

function DateTile({ date, muted = false }: { date: string; muted?: boolean }) {
  return (
    <div className={`w-14 shrink-0 rounded-xl border border-forest/10 py-2 text-center ${muted ? 'bg-white' : 'bg-sand'}`}>
      <div className={`text-2xs font-semibold ${muted ? 'text-muted' : 'text-clay-deep'}`}>{tripDateParts(date, { month: 'short' })}</div>
      <div className={`mt-0.5 font-display text-2xl font-semibold leading-none ${muted ? 'text-forest/60' : 'text-forest'}`}>
        {tripDateParts(date, { day: 'numeric' })}
      </div>
      <div className="mt-1 text-2xs text-muted">{tripDateParts(date, { weekday: 'short' })}</div>
    </div>
  );
}

/** The booking steps at row size. Same steps and marks as the stepper in the booking and payment modals. */
function RowStepper({ progress }: { progress: Progress }) {
  return (
    <ol className="flex items-center gap-2 text-xs" aria-label="Booking steps">
      {BOOKING_STEPS.map((label, i) => {
        const done = i < progress.step;
        const current = i === progress.step;
        const failed = current && (progress.rejected || !!progress.noRoom);
        // Phones name only the step in progress, or the last one once all are done.
        const named = current || (progress.step === 3 && i === BOOKING_STEPS.length - 1);
        return (
          <li key={label} className={`flex items-center gap-2 ${i < BOOKING_STEPS.length - 1 ? 'flex-1 sm:flex-none' : ''}`}>
            <span
              aria-hidden="true"
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-2xs font-semibold tabular-nums ${
                done ? 'bg-moss text-forest' : failed ? 'bg-rose-600 text-white' : current ? 'bg-forest text-white' : 'bg-forest/10 text-muted'
              }`}
            >
              {done ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span
              className={`whitespace-nowrap font-semibold ${
                current ? (failed ? 'text-rose-700' : 'text-forest') : `${done ? 'text-forest/60' : 'text-muted'} ${named ? '' : 'hidden sm:inline'}`
              }`}
            >
              {label}
              <span className="sr-only">
                {done ? ': done' : current ? (progress.noRoom ? ': not enough seats left' : failed ? ': receipt rejected' : ': in progress') : ': not started'}
              </span>
            </span>
            {i < BOOKING_STEPS.length - 1 && (
              // The line fills when the step before it is done.
              <span aria-hidden="true" className="relative h-0.5 min-w-4 flex-1 overflow-hidden rounded-full bg-forest/10 sm:w-6 sm:flex-none">
                <span
                  className={`absolute inset-0 origin-left rounded-full bg-forest/40 transition-transform duration-500 ease-out motion-reduce:transition-none ${
                    done ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function statusOf(b: Booking, kind: Scope, p: Progress): { text: string; tone: string } {
  if (kind === 'cancelled') return { text: 'Cancelled', tone: 'text-muted' };
  if (kind === 'past') return { text: 'Completed', tone: 'text-forest/70' };
  const seats = b.batchId; // Bookings on a free date take no seats.
  if (p.step === 3) return { text: seats ? 'Confirmed · seats held' : 'Confirmed', tone: 'text-emerald-700' };
  if (p.step === 2) return { text: seats ? 'Receipt in review · seats held' : 'Receipt in review', tone: 'text-amber-700' };
  if (p.noRoom) {
    const { left, closed } = p.noRoom;
    const text = closed
      ? 'Departure closed'
      : left
      ? `Only ${left} seat${left === 1 ? '' : 's'} left · you need ${b.participantCount}`
      : 'Departure full · others paid first';
    return { text, tone: 'text-rose-700' };
  }
  if (p.rejected) return { text: seats ? 'Receipt rejected · seats released' : 'Receipt rejected', tone: 'text-rose-700' };
  return { text: seats ? 'Not paid · no seats held yet' : 'Not paid yet', tone: 'text-clay-deep' };
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`Your rating: ${rating} out of 5`}>
      {Array.from({ length: rating }).map((_, i) => (
        <Star key={i} className="h-3.5 w-3.5 fill-amber-500" aria-hidden="true" />
      ))}
    </span>
  );
}

function BookingRow({
  booking,
  kind,
  adventure,
  progress: p,
  open,
  onToggle,
  action,
  logbook,
  onPay,
  onWriteLogbook,
}: {
  booking: Booking;
  kind: Scope;
  adventure?: Adventure;
  progress: Progress;
  open: boolean;
  onToggle: () => void;
  action: RowAction | null;
  logbook?: Review;
  onPay: () => void;
  onWriteLogbook: () => void;
}) {
  const status = statusOf(booking, kind, p);
  const panelId = `booking-${booking.id}-details`;
  const muted = kind !== 'upcoming';
  const today = kind === 'upcoming' && isTripToday(booking.date);

  return (
    <li className={open ? 'bg-sand-light/60' : ''}>
      {/* Summary: the title button covers the row and opens the details; the action sits above it. */}
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-sand-light phone:px-4">
        <DateTile date={booking.date} muted={muted} />

        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-snug text-forest sm:text-lg">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={open}
              aria-controls={panelId}
              className={`text-left after:absolute after:inset-0 after:content-[''] hover:text-forest-light ${focusRing} rounded`}
            >
              {booking.adventureTitle}
            </button>
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {joinersOf(booking)}
            <span className="mx-1.5 text-forest/30" aria-hidden="true">·</span>
            <span className="tabular-nums">{priceOf(booking)}</span>
            {kind === 'upcoming' && (
              <>
                <span className="mx-1.5 text-forest/30" aria-hidden="true">·</span>
                <span className={today || daysUntil(booking.date) <= 7 ? 'font-semibold text-clay-deep' : ''}>
                  {countdownLabel(booking.date)}
                </span>
              </>
            )}
          </p>
          {kind === 'upcoming' ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 phone:hidden">
              <RowStepper progress={p} />
              <span className={`text-xs font-semibold ${status.tone}`}>{status.text}</span>
            </div>
          ) : (
            <p className={`mt-1 flex items-center gap-2 text-xs font-semibold ${status.tone}`}>
              {status.text}
              {logbook && <Stars rating={logbook.rating} />}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* An open row's details carry its actions. */}
          {action && !open && <ActionControl action={action} className="relative z-10 phone:hidden" />}
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-forest/50 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          />
        </div>

        {/* Phones: steps, status and the action under the name. */}
        {kind === 'upcoming' && (
          <div className="col-span-3 hidden space-y-1.5 phone:block">
            <RowStepper progress={p} />
            <p className={`text-xs font-semibold ${status.tone}`}>{status.text}</p>
          </div>
        )}
        {action && !open && <ActionControl action={action} className="relative z-10 col-span-3 hidden w-full phone:flex" />}
      </div>

      {open && (
        <div id={panelId} className="grid gap-6 px-5 pb-6 pt-1 sm:pl-[5.75rem] md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] phone:px-4 phone:pb-5">
          <div className="min-w-0">
            {kind === 'upcoming' && <NextSteps booking={booking} progress={p} onPay={onPay} />}
            {kind === 'past' && <LogbookSlot entry={logbook} onWrite={onWriteLogbook} />}
            {kind === 'cancelled' && (
              <div className="rounded-xl border border-forest/10 bg-white p-4 text-sm text-muted">
                This booking was cancelled.{' '}
                <Link href={`/adventures/${booking.adventureId}`} className="font-semibold text-forest underline underline-offset-2 hover:text-forest-light">
                  Book this trip again
                </Link>
              </div>
            )}
          </div>
          <TripFacts booking={booking} adventure={adventure} kind={kind} confirmed={p.step === 3} />
        </div>
      )}
    </li>
  );
}

type StepState = 'done' | 'waiting' | 'todo' | 'later' | 'info';
type Task = { key: string; icon: typeof Wallet; title: string; detail: string; state: StepState; action?: RowAction };

/** What is left for this booking, in order. The first open task gets the filled button. */
function NextSteps({ booking, progress, onPay }: { booking: Booking; progress: Progress; onPay: () => void }) {
  const today = isTripToday(booking.date);
  const tasks: Task[] = [
    progress.step >= 2
      ? {
          key: 'pay',
          icon: Wallet,
          title: 'Payment',
          state: 'done',
          detail: booking.batchId ? 'Receipt sent. Your seats are held.' : 'Receipt sent.',
        }
      : progress.noRoom
      ? {
          key: 'pay',
          icon: Wallet,
          title: 'Payment',
          state: 'todo',
          detail: `${noRoomText(progress.noRoom, booking.participantCount)} Don’t send money for this booking. Pick another date, or contact support if you already paid.`,
          action: { label: 'See other dates', href: `/adventures/${booking.adventureId}` },
        }
      : {
          key: 'pay',
          icon: Wallet,
          title: 'Payment',
          state: 'todo',
          detail: progress.rejected
            ? 'We couldn’t match your receipt, so your seats were released. Send a new one to get them back.'
            : 'Seats go to joiners who pay first. Send the deposit and upload the receipt to secure yours.',
          action: { label: progress.rejected ? 'Upload new receipt' : 'Pay deposit', onClick: onPay },
        },
    progress.step === 3
      ? { key: 'verify', icon: ShieldCheck, title: 'Verification', state: 'done', detail: 'Payment verified. Your booking is confirmed.' }
      : progress.step === 2
      ? {
          key: 'verify',
          icon: ShieldCheck,
          title: 'Verification',
          state: 'waiting',
          detail: 'We’re checking your receipt with the bank. You’ll get a notification once it’s verified.',
          action: { label: 'Update receipt', onClick: onPay },
        }
      : { key: 'verify', icon: ShieldCheck, title: 'Verification', state: 'later', detail: 'Starts when you send your receipt.' },
    booking.waiverSigned
      ? { key: 'waiver', icon: Signature, title: 'Safety waiver', state: 'done', detail: 'Signed.' }
      : {
          key: 'waiver',
          icon: Signature,
          title: 'Safety waiver',
          state: 'todo',
          detail: 'Emergency contact and medical info, needed before pickup.',
          action: { label: 'Sign waiver', href: `/bookings/${booking.id}/prep` },
        },
    today
      ? {
          key: 'checkin',
          icon: UserCheck,
          title: 'Check-in',
          state: booking.checkedIn ? 'done' : 'info',
          detail: booking.checkedIn ? 'You’re checked in. Enjoy the trail!' : 'Show your voucher to the coordinator at assembly.',
          action: booking.checkedIn ? undefined : { label: 'Assembly point', href: `/bookings/${booking.id}/prep` },
        }
      : {
          key: 'pack',
          icon: Backpack,
          title: 'Packing & assembly',
          state: 'info',
          detail: 'Gear checklist, pickup point and jump-off details.',
          action: { label: 'Open checklist', href: `/bookings/${booking.id}/prep` },
        },
  ];
  // With no seats left, this booking can't go ahead, so the steps after payment don't apply.
  const shown = progress.noRoom ? tasks.filter((t) => t.key === 'pay') : tasks;
  const firstTodo = shown.find((t) => t.state === 'todo')?.key;

  return (
    <section aria-label="Next steps">
      <h3 className="text-sm font-semibold text-forest">{today ? 'Trip day' : 'Next steps'}</h3>
      <ol className="mt-1 divide-y divide-forest/10">
        {shown.map((t) => {
          const Icon = t.icon;
          const marker =
            t.state === 'done' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            ) : t.state === 'waiting' ? (
              <Clock className="h-5 w-5 text-amber-600" aria-hidden="true" />
            ) : (
              <Icon
                className={`h-5 w-5 ${t.state === 'todo' ? (t.key === 'pay' && (progress.rejected || progress.noRoom) ? 'text-rose-600' : 'text-clay') : 'text-forest/40'}`}
                aria-hidden="true"
              />
            );
          const stateText =
            t.state === 'done' ? 'Done' : t.state === 'waiting' ? 'In review' : t.state === 'todo' ? 'To do' : t.state === 'later' ? 'Later' : undefined;
          const primary = t.key === firstTodo;
          return (
            <li key={t.key} className={`flex items-start gap-3 py-3 ${primary ? 'phone:flex-wrap' : 'phone:items-center'}`}>
              <span className="mt-0.5 shrink-0">{marker}</span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${t.state === 'done' || t.state === 'later' ? 'text-forest/60' : 'text-forest'}`}>
                  {t.title}
                  {stateText && <span className="sr-only">: {stateText}</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted">{t.detail}</p>
              </div>
              {t.action && (
                <ActionControl
                  action={{ ...t.action, primary } as RowAction}
                  className={primary ? 'shrink-0 phone:ml-8 phone:w-[calc(100%-2rem)]' : 'shrink-0 phone:px-3'}
                />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TripFacts({
  booking,
  adventure,
  kind,
  confirmed,
}: {
  booking: Booking;
  adventure?: Adventure;
  kind: Scope;
  confirmed: boolean;
}) {
  const names = booking.participantNames?.filter(Boolean) ?? [];
  return (
    <aside className="min-w-0 space-y-4" aria-label="Trip details">
      <img
        src={adventure?.imageUrl || FALLBACK_COVER}
        alt=""
        className={`h-32 w-full rounded-xl object-cover phone:h-28 ${kind === 'upcoming' ? '' : 'opacity-80'}`}
      />
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted">Date</dt>
        <dd className="font-semibold text-forest">
          {tripDateParts(booking.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </dd>
        {adventure?.location && (
          <>
            <dt className="text-muted">Where</dt>
            <dd className="font-semibold text-forest">{adventure.location}</dd>
          </>
        )}
        <dt className="text-muted">Joiners</dt>
        <dd className="font-semibold text-forest">
          {booking.participantCount}
          {names.length > 0 && <span className="font-normal text-muted"> · {names.join(', ')}</span>}
        </dd>
        <dt className="text-muted">Total</dt>
        <dd className="font-semibold text-forest tabular-nums">{priceOf(booking)}</dd>
        <dt className="text-muted">Reference</dt>
        <dd className="truncate font-mono text-xs font-semibold leading-5 text-forest" title={booking.id}>
          #{booking.id.slice(0, 8)}
        </dd>
      </dl>
      <Link
        href={`/bookings/${booking.id}`}
        className={`group inline-flex items-center gap-1 rounded text-xs font-semibold text-forest hover:text-forest-light tap ${focusRing}`}
      >
        {confirmed && kind !== 'cancelled' ? 'View voucher' : 'View booking'}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </aside>
  );
}

function LogbookSlot({ entry, onWrite }: { entry?: Review; onWrite: () => void }) {
  if (entry) {
    return (
      <figure className="rounded-xl border border-forest/10 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <figcaption className="flex items-center gap-1.5 text-xs font-semibold text-clay-deep">
            <Award className="h-3.5 w-3.5" aria-hidden="true" /> Summit Logbook
          </figcaption>
          <Stars rating={entry.rating} />
        </div>
        <blockquote className="mt-2 text-sm leading-relaxed text-forest/85">&ldquo;{entry.comment}&rdquo;</blockquote>
        <p className="mt-2 text-xs text-muted">
          Logged{' '}
          {new Date(entry.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </figure>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-forest/20 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-sm text-muted">
        <MessageSquare className="h-4 w-4 shrink-0 text-clay" aria-hidden="true" />
        How was the climb? Add it to the Summit Logbook.
      </p>
      <button type="button" onClick={onWrite} className={`${secondaryBtn} shrink-0`}>
        <Award className="h-3.5 w-3.5 text-clay" aria-hidden="true" />
        Write logbook
      </button>
    </div>
  );
}
