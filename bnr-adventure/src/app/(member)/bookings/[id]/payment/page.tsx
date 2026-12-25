'use client';

import { PaymentSkeleton } from '@/frontend/components/skeletons/BookingSkeletons';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, X } from 'lucide-react';
import PaymentForm from '@/frontend/components/bookings/PaymentForm';
import { useSession } from '@/frontend/hooks/useSession';
import { useBookingView } from '@/frontend/data/bookingCache';
import { friendlyError } from '@/frontend/lib/friendlyError';

/**
 * Direct link to a booking's payment step (from the booking page, notifications, or after a refresh).
 * Shows the same form as the payment modal on My bookings, framed the same way.
 */
export default function BookingPaymentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, signedOut } = useSession();
  // Signed out: log in first, then come back here.
  useEffect(() => {
    if (signedOut) router.replace(`/?auth=login&next=/bookings/${params.id}/payment`);
  }, [signedOut, router, params.id]);
  // The same cached read as the voucher page: opened from there, this page shows at once.
  const { data: view, error } = useBookingView(params.id, !!user);

  if (signedOut || (!view && !error)) return <PaymentSkeleton />;

  if (!view) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-4 font-manrope">
        <div className="bg-sand-light border border-forest/15 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-clay mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold text-forest mb-2">Reservation not found</h2>
          <p className="text-sm text-forest/70 mb-6">{friendlyError(error, 'This reservation could not be retrieved.')}</p>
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

  const { booking, adventure } = view;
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
