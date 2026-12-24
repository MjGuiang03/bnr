'use client';

import { VoucherSkeleton } from '@/frontend/components/skeletons/BookingSkeletons';
import PickupPointsList from '@/frontend/components/adventures/PickupPointsList';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  ArrowLeft,
  Printer,
  MapPin,
  AlertCircle,
  PhoneCall,
  Sun,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { Booking, Adventure } from '@/shared/types';
import { getAdventureById, getBookingById, getDepartureBatchById, getSystemConfig } from '@/frontend/data/client';
import { isTripToday, sortPickups, tripDay } from '@/shared/lib/tripDate';

export default function SingleBookingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Trip-day extras; the voucher still renders without them.
  const [hotline, setHotline] = useState('');
  const [coordinatorName, setCoordinatorName] = useState('');

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?next=/bookings/${params.id}`);
      return;
    }

    if (!params?.id) return;

    // Load booking directly or from API
    getBookingById(params.id)
      .then(async (b) => {
        if (!b) {
          // Fallback to fetch from API
          const res = await fetch(`/api/bookings/${params.id}`);
          if (res.ok) {
            const data = await res.json();
            return data as Booking;
          }
          return null;
        }
        return b;
      })
      .then(async (b) => {
        if (!b) {
          setError('Booking record not found.');
          setLoading(false);
          return;
        }
        setBooking(b);
        if (isTripToday(b.date)) {
          getSystemConfig().then((c) => setHotline(c.emergencyHotline)).catch(() => {});
          if (b.batchId) {
            getDepartureBatchById(b.batchId)
              .then((batch) => setCoordinatorName(batch?.coordinatorName || ''))
              .catch(() => {});
          }
        }
        if (b.adventureId) {
          const adv = await getAdventureById(b.adventureId);
          if (adv) setAdventure(adv);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to load booking details.');
        setLoading(false);
      });
  }, [params.id, router]);

  if (loading) return <VoucherSkeleton />;

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-forest/15 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-clay/10 text-clay flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-forest mb-2">Reservation not found</h2>
          <p className="text-xs sm:text-sm text-muted mb-6">
            We could not locate this booking voucher. It may have expired or belongs to another explorer account.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/my-bookings"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to My Bookings
            </Link>
            <Link
              href="/home"
              className="inline-flex items-center justify-center text-xs font-semibold text-forest/70 hover:text-forest py-2"
            >
              Back to Explorer Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // One status for the whole voucher, same rules as the My bookings cards.
  const isCancelled = booking.status === 'cancelled';
  const isPaid = booking.status === 'confirmed' || booking.paymentStatus === 'verified';
  const isUnderReview = !isPaid && booking.paymentStatus === 'payment_submitted';
  const status = isCancelled
    ? { label: 'Cancelled', dot: 'bg-rose-400', pill: 'bg-rose-500/20 border-rose-400 text-rose-200' }
    : isPaid
    ? { label: 'Confirmed', dot: 'bg-emerald-400', pill: 'bg-emerald-500/20 border-emerald-400 text-emerald-200' }
    : isUnderReview
    ? { label: 'Payment under review', dot: 'bg-amber-400', pill: 'bg-amber-500/20 border-amber-400 text-amber-200' }
    : { label: 'Awaiting deposit', dot: 'bg-clay', pill: 'bg-clay/25 border-clay text-white' };

  // Trip-day mode: confirmed and departing today (Philippine time).
  const isTripDay = isPaid && !isCancelled && isTripToday(booking.date);
  const pickups = sortPickups(adventure?.pickupPoints ?? []);
  const [firstPickup, nextPickup] = pickups;

  // Noon UTC keeps the calendar day the same in every timezone.
  const formattedDate = new Date(`${tripDay(booking.date)}T12:00:00Z`).toLocaleDateString('en-PH', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Manila',
  });

  return (
    <div className="min-h-screen bg-sand text-ink py-5 px-4 sm:px-6 lg:px-8 phone:px-4 phone:pb-4 phone:pt-0">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-3 print:hidden phone:hidden">
          <Link
            href="/my-bookings"
            className="inline-flex items-center gap-2 text-xs font-semibold text-forest/80 hover:text-forest transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            My bookings
          </Link>
          {isPaid && <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-forest/15 text-xs font-semibold text-forest hover:bg-forest/5 shadow-sm transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print voucher
          </button>}
        </div>

        {/* Browser print (Ctrl+P) still works, so mark unconfirmed copies as invalid. */}
        {!isPaid && (
          <p className="hidden print:block mb-4 text-sm font-semibold text-rose-700">
            Not a valid voucher. This booking is not confirmed yet.
          </p>
        )}

        <div className="bleed bg-white rounded-2xl border border-forest/15 shadow-sm overflow-hidden print:shadow-none print:border-none">
          {/* Header: trip, where, status */}
          <div className="bg-forest text-white px-5 py-4 sm:px-6 sm:py-5 phone:px-4 phone:pb-5 phone:pt-2">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-moss mb-0.5">{isPaid ? 'Voucher' : 'Booking details'}</p>
                <h1 className="font-display text-xl sm:text-2xl font-medium tracking-tight leading-tight">
                  {booking.adventureTitle}
                </h1>
                {adventure && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-moss">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {adventure.location}
                    <span className="mx-1 text-white/30" aria-hidden="true">·</span>
                    {adventure.difficulty}
                  </p>
                )}
              </div>
              <span className={`shrink-0 self-start inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border text-xs font-semibold ${status.pill}`}>
                <span className={`w-2 h-2 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </div>
            {!isPaid && !isCancelled && (
              <p className="mt-2 text-xs text-white/70">
                Your voucher will be ready once we confirm your deposit.
              </p>
            )}
          </div>

          {/* Trip day: what the joiner needs at pickup, first */}
          {isTripDay && (
            <section className="bg-clay/10 border-b border-clay/20 px-5 py-4 sm:px-6 phone:px-4 font-manrope print:hidden" aria-label="Trip day">
              {!booking.waiverSigned && (
                <div role="alert" className="mb-3 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-rose-300 bg-rose-50 p-3">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-rose-800">Sign your waiver before pickup.</p>
                    <p className="text-xs text-rose-700">You can’t join the trail without it.</p>
                  </div>
                  <Link
                    href={`/bookings/${params.id}/prep`}
                    className="shrink-0 text-center rounded-full bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs phone:text-sm font-semibold text-white"
                  >
                    Sign waiver now
                  </Link>
                </div>
              )}

              <p className="flex items-center gap-2 font-display text-lg font-semibold text-forest">
                <Sun className="w-5 h-5 text-clay" aria-hidden="true" />
                Your trip is today
              </p>
              <p className="mt-0.5 text-xs text-forest/70">
                {formattedDate}
                {coordinatorName && <> · Coordinator: {coordinatorName}</>}
              </p>

              {firstPickup && (
                <div className="mt-3">
                  <p className="text-xs text-muted">First pickup</p>
                  <p className="text-sm font-semibold text-forest">
                    {firstPickup.time && <span className="tabular-nums">{firstPickup.time} · </span>}
                    {firstPickup.place}
                  </p>
                  {nextPickup && (
                    <p className="text-xs text-forest/60 mt-0.5">
                      Next: {nextPickup.time ? `${nextPickup.time} · ` : ''}
                      {nextPickup.place}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                {hotline && (
                  <a
                    href={`tel:${hotline.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-forest hover:bg-forest-deep px-4 py-2 text-xs phone:text-sm font-semibold text-white"
                  >
                    <PhoneCall className="w-4 h-4" /> Call hotline <span className="font-mono">{hotline}</span>
                  </a>
                )}
                <p className="text-xs text-forest/70">
                  Show this voucher at check-in. Ref <span className="font-mono font-semibold">{booking.id.slice(0, 8)}</span>
                </p>
              </div>
            </section>
          )}

          <div className="px-5 py-4 sm:px-6 sm:py-5 space-y-5 font-manrope phone:px-4 phone:py-4 phone:space-y-4">
            {/* Key facts */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 pb-4 border-b border-forest/10">
              <div>
                <dt className="text-xs text-muted">Date</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest">{formattedDate}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Joiners</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest tabular-nums">{booking.participantCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Total</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest tabular-nums">
                  ₱{booking.price ? booking.price.toLocaleString() : '2,500'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Reference</dt>
                <dd className="mt-0.5 text-sm font-semibold text-forest font-mono truncate" title={booking.id}>
                  {booking.id.slice(0, 8)}
                </dd>
              </div>
            </dl>

            {/* To-do: payment + waiver */}
            {!isCancelled && (
              <section>
                <h2 className="font-display text-base font-semibold text-forest mb-2">
                  {isTripDay ? 'Trip day checklist' : 'Before your trip'}
                </h2>
                <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/15">
                  <li className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5">
                    <div className="flex items-start gap-3">
                      {isPaid ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Clock className={`w-5 h-5 shrink-0 ${isUnderReview ? 'text-amber-600' : 'text-clay'}`} />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-forest">Deposit</p>
                        <p className="text-xs text-muted mt-0.5">
                          {isPaid
                            ? 'Paid. Your slot is secured.'
                            : isUnderReview
                            ? 'Slip received. We’re checking it with the bank.'
                            : 'Pay 50% via GCash or Maya to secure your slot.'}
                        </p>
                      </div>
                    </div>
                    {!isPaid && (
                      <Link
                        href={`/bookings/${params.id}/payment`}
                        className="shrink-0 self-start sm:self-auto phone:self-stretch phone:flex phone:items-center phone:justify-center phone:text-sm px-3.5 py-1.5 rounded-full bg-forest hover:bg-forest-deep text-white text-xs font-semibold transition-colors print:hidden"
                      >
                        {isUnderReview ? 'Update slip' : 'Pay deposit'}
                      </Link>
                    )}
                  </li>
                  <li className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5">
                    <div className="flex items-start gap-3">
                      {booking.waiverSigned ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Clock className="w-5 h-5 text-clay shrink-0" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-forest">Gear checklist &amp; safety waiver</p>
                        <p className="text-xs text-muted mt-0.5">
                          {booking.waiverSigned ? 'Waiver signed.' : 'Sign the waiver before departure.'}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/bookings/${params.id}/prep`}
                      className="shrink-0 self-start sm:self-auto phone:self-stretch phone:flex phone:items-center phone:justify-center phone:text-sm px-3.5 py-1.5 rounded-full border border-forest/25 hover:bg-forest/5 text-forest text-xs font-semibold transition-colors print:hidden"
                    >
                      {booking.waiverSigned ? 'View checklist' : 'Sign waiver'}
                    </Link>
                  </li>
                  {isTripDay && (
                    <li className="flex items-start gap-3 px-4 py-2.5">
                      {booking.checkedIn ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <UserCheck className="w-5 h-5 text-forest/40 shrink-0" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-forest">Check-in</p>
                        <p className="text-xs text-muted mt-0.5">
                          {booking.checkedIn ? 'Checked in. Enjoy the trail!' : 'Your coordinator checks you in at pickup.'}
                        </p>
                      </div>
                    </li>
                  )}
                </ul>
              </section>
            )}

            {/* Joiners */}
            {booking.participantNames && booking.participantNames.length > 0 && (
              <section>
                <h2 className="font-display text-base font-semibold text-forest mb-2">Joiners</h2>
                <ol className="grid sm:grid-cols-2 gap-2">
                  {booking.participantNames.map((name, idx) => (
                    <li key={idx} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-sand/50">
                      <span className="w-6 h-6 rounded-full bg-forest text-white grid place-items-center text-2xs font-semibold shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-forest truncate">{name}</span>
                      {idx === 0 && <span className="ml-auto text-xs text-muted shrink-0">Lead</span>}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Inclusions */}
            {adventure?.includes && adventure.includes.length > 0 && (
              <section>
                <h2 className="font-display text-base font-semibold text-forest mb-2">Included</h2>
                <ul className="grid sm:grid-cols-2 gap-2 text-sm text-ink">
                  {adventure.includes.map((inc, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                      {inc}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Pickup points */}
            {!isCancelled && (adventure?.pickupPoints?.length ?? 0) > 0 && (
              <section>
                <h2 className="font-display text-base font-semibold text-forest mb-2">Pickup points</h2>
                <PickupPointsList points={adventure?.pickupPoints} />
              </section>
            )}

            {/* Coordinator note (the trip-day banner replaces it on the day) */}
            {!isCancelled && !isTripDay && (
              <p className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-sand-light text-xs text-forest/80 leading-relaxed">
                <PhoneCall className="w-4 h-4 text-clay shrink-0 mt-px" />
                Your coordinator will text you 48 hours before departure with the meet-up point and time.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
