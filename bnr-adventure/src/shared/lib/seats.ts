// Which bookings take seats on a departure (ADR-029). Shared by the server's seat counter
// (src/backend/data/prisma/bookings.ts) and the payment form's "is there still room?" check.

/**
 * A booking takes seats on its departure only once it is paid for: the traveler sent a payment
 * receipt (seats are held while staff check it), the payment was verified, or staff confirmed the
 * booking. Unpaid, rejected and cancelled bookings hold no seats, so seats go to whoever pays first.
 * `DepartureBatch.bookedSlots` is the sum of `participantCount` over the bookings this is true for.
 */
export const holdsSeats = (b: { status: string; paymentStatus?: string | null }) =>
  b.status !== 'cancelled' &&
  (b.status === 'confirmed' ||
    b.status === 'completed' ||
    b.paymentStatus === 'payment_submitted' ||
    b.paymentStatus === 'verified');
