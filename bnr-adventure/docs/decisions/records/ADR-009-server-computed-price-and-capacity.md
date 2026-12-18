# ADR-009: The server calculates price and checks seats

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature / Security

## Context
The booking form calculates a price and sends it. A user can change values in the browser.

## Options Considered
Not documented.

## Decision
`createBooking` in `src/backend/data/prisma/` ignores the browser price. In one transaction it reads the adventure and the batch, checks the status and seats, updates `bookedSlots`, and saves `price = unitPrice × joiners`. The booking always belongs to the session user.

## Rationale
Documented in code comments:
- `src/backend/data/prisma/`: "Price and capacity are decided here, never by the browser."
- `src/app/api/bookings/route.ts`: "The booking always belongs to the signed-in user; price is computed on the server."

## Advantages
- A user cannot change the price or book for another user.
- Seat checks and seat updates happen together.

## Disadvantages and Trade-offs
- Browser-storage mode does not follow this rule (KI-01).
- No row lock: parallel requests can overbook (KI-15).

## Consequences
- `Booking.price` is the total. Revenue code must not multiply it again (`src/shared/lib/revenue.ts`).

## Related Components
- `src/backend/data/prisma/`, `src/app/api/bookings/route.ts`, `src/frontend/components/bookings/BookingForm.tsx`, tables `Booking`, `DepartureBatch`

## References
- [Business logic](../../workflows/business-logic.md#price)
