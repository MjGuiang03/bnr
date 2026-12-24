# ADR-029: A booking takes seats only when it is paid for

- Date: 2026-12-24
- Status: Accepted
- Category: Feature
- Changes: the seat rule of [ADR-009](ADR-009-server-computed-price-and-capacity.md) and the "unpaid booking holds seats" consequence of [ADR-011](ADR-011-booking-status-lifecycle.md)

## Context
`createBooking` took the seats on the departure when the booking was made, before any payment. Unpaid bookings held seats with no time limit, so a departure could show as sold out while most of its joiners had not paid. On 2026-12-24 the developer said that a booking must not reserve the slot until the traveler has paid.

## Options Considered
1. Keep taking seats when the booking is made.
2. Take seats when the traveler sends the payment receipt. Give them back if the admin rejects it.
3. Take seats only when the admin verifies the payment.

## Decision
Use option 2 (chosen by the developer on 2026-12-24).

- A booking holds seats when its status is not `cancelled` and one of these is true: `paymentStatus` is `payment_submitted` or `verified`, or `status` is `confirmed` or `completed` (staff confirmed it). The rule is `holdsSeats` in `src/shared/lib/seats.ts`.
- `bookedSlots` is the sum of `participantCount` over the bookings that hold seats.
- `createBooking` checks that the departure has room, but does not take seats.
- `createPaymentReceipt` takes the seats in the same transaction as the receipt. If the departure is full or closed, it saves nothing and returns HTTP 409 with a message that tells the traveler to contact support if they already sent money.
- Rejecting a receipt gives the seats back, unless another receipt for the booking is still waiting for review. Verifying, confirming or reactivating a booking that holds no seats takes them, or fails if too few are left.
- Every status or payment change locks the booking row (`lockBooking`) and moves seats through `changeBooking`, so the seats move once.
- The payment form checks the seats left before it shows the payment accounts, and tells the traveler not to send money when the departure has no room.
- Migration `20261224180000_seats_for_paid_bookings_only` recounts `bookedSlots` and the departure status for existing data.

## Rationale
Option 3 lets two travelers pay for the last seat; the later one finds out only at verification and needs a refund. Option 2 holds the seat from the moment the traveler shows proof of payment.

## Advantages
- Unpaid bookings no longer block other joiners.
- Seats left on a departure show paid joiners only.

## Disadvantages and Trade-offs
- More bookings than seats can exist for a departure. The first travelers to send a receipt get the seats.
- A traveler can send money and then find the departure full when they upload the receipt (small window). Support handles the refund or transfer.

## Consequences
- Notifications and the payment form no longer say that an unpaid slot is "on hold".
- Browser-storage mode still saves new bookings as `confirmed` (ADR-002), so there the seats are still counted when the booking is made. Browser-storage mode was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)).

## Related Components
- `src/shared/lib/seats.ts`, `src/backend/data/prisma/bookings.ts`, `src/backend/data/prisma/payments.ts`, `src/app/api/bookings/[id]/payment/route.ts`, `src/frontend/components/bookings/PaymentForm.tsx`

## References
- [Departure schedules](../../modules/departure-schedules.md#seat-rules)
- [Business logic](../../workflows/business-logic.md#capacity)
