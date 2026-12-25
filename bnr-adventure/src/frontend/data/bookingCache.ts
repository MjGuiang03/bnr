'use client';

// Keeps the traveler's cached booking reads in step after a write, so every page shows the change at
// once: /my-bookings and /profile (getMyBookingsView), the voucher and payment page (getBookingView),
// and the prep page (getBookingPrep). Open pages then refetch to confirm.
import type { Booking, BookingWaiver } from '@/shared/types';
import { refreshRpc, setRpc, updateRpc, useRpc } from '@/frontend/data/hooks';

/**
 * The voucher and payment pages: booking, trip, departure and hotline in one cached read. The departure
 * also goes into its own cache entry, which PaymentForm reads for the seats left.
 */
export function useBookingView(id: string | undefined, enabled: boolean) {
  return useRpc(enabled && id ? 'getBookingView' : null, [id ?? ''], {
    onSuccess: (view) => {
      if (view.departure) void setRpc('getDepartureBatchById', [view.departure.id], view.departure);
    },
  });
}

/** Applies a change to one booking in every cached read that holds it. */
function changeBooking(id: string, patch: Partial<Booking>) {
  const apply = (b: Booking) => (b.id === id ? { ...b, ...patch } : b);
  return Promise.all([
    updateRpc('getMyBookingsView', (v) => ({ ...v, bookings: v.bookings.map(apply) })),
    updateRpc('getBookingView', (v) => (v.booking.id === id ? { ...v, booking: apply(v.booking) } : v)),
    updateRpc('getBookingPrep', (v) => (v.booking.id === id ? { ...v, booking: apply(v.booking) } : v)),
  ]);
}

/** After a receipt is sent: the booking shows "in review" everywhere at once. */
export async function paymentSent(id: string) {
  await changeBooking(id, { paymentStatus: 'payment_submitted' });
  await refreshRpc('getMyBookingsView', 'getBookingView', 'getBookingPrep');
}

/** After the safety waiver is saved: the booking shows it signed, and the prep page keeps the saved copy. */
export async function waiverSaved(id: string, waiver: BookingWaiver) {
  await changeBooking(id, { waiverSigned: true });
  await setRpc('getBookingPrep', [id], (v) => v && { ...v, waiver });
  await refreshRpc('getMyBookingsView', 'getBookingView');
}
