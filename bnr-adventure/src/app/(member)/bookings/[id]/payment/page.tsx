'use client';

import { PaymentSkeleton } from '@/frontend/components/skeletons/BookingSkeletons';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, X } from 'lucide-react';
import { Booking, Adventure } from '@/shared/types';
import { getAdventureById, getBookingById } from '@/frontend/data/client';
import PaymentForm from '@/frontend/components/bookings/PaymentForm';

/**
 * Direct link to a booking's payment step (from the booking page, notifications, or after a refresh).
 * Shows the same form as the payment modal on My bookings, framed the same way.
 */
export default function BookingPaymentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('bnr-current-user');
    if (!userStr) {
      router.push(`/login?next=/bookings/${params.id}/payment`);
      return;
    }

    if (!params?.id) return;

    getBookingById(params.id)
      .then(async (b) => {
        if (!b) {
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
        if (b.adventureId) {
          const adv = await getAdventureById(b.adventureId).catch(() => null);
          setAdventure(adv);
        }
      })
      .catch((err) => {
        console.error('Error loading booking:', err);
        setError('Failed to load reservation details.');
      })
      .finally(() => setLoading(false));
  }, [params.id, router]);

  if (loading) return <PaymentSkeleton />;

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope">
        <div className="bg-sand-light border border-forest/15 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-clay mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold text-forest mb-2">Reservation not found</h2>
          <p className="text-sm text-forest/70 mb-6">{error || 'This reservation could not be retrieved.'}</p>
          <Link
            href="/my-bookings"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-full bg-forest text-white font-semibold text-xs hover:bg-forest-deep transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const total = booking.price || 2500;

  return (
    <div className="min-h-screen bg-sand font-manrope text-forest py-10 px-4 phone:p-0 phone:bg-sand-light">
      <div className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-forest/15 bg-sand-light shadow-sm phone:rounded-none phone:border-0 phone:shadow-none">
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-3 border-b border-forest/10 phone:px-4">
          <div className="min-w-0">
            <h1 className="font-display text-xl font-semibold">Pay for {booking.adventureTitle}</h1>
            <p className="mt-1 text-sm text-muted break-words">
              {adventure?.location ? `${adventure.location} · ` : ''}₱{total.toLocaleString()} total
            </p>
          </div>
          <Link
            href={`/bookings/${booking.id}`}
            aria-label="Back to booking"
            className="shrink-0 grid h-9 w-9 place-items-center rounded-full bg-sand hover:bg-forest/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest phone:hidden"
          >
            <X className="h-4 w-4" />
          </Link>
        </header>
        <div className="px-6 py-5 phone:px-4 phone:py-4">
          <PaymentForm booking={booking} />
        </div>
      </div>
    </div>
  );
}
