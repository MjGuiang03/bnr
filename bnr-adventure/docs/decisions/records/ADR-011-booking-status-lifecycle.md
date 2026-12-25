# ADR-011: Bookings start pending and unpaid, and are confirmed by payment verification

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted. The seat rule changed in [ADR-029](ADR-029-seats-taken-at-payment.md) on 2026-12-24.
- Category: Feature

## Context
A booking held seats before payment (until ADR-029).

## Options Considered
Not documented. Browser-storage mode still makes bookings as `confirmed` (old behavior in `src/shared/localStore/index.ts`). Browser-storage mode was removed on 2026-12-24 ([ADR-032](ADR-032-database-only.md)).

## Decision
In database mode, `createBooking` sets `status = pending` and `paymentStatus = unpaid`. `updatePaymentReceiptStatus(..., 'verified')` sets `status = confirmed` and `paymentStatus = verified`.

## Rationale
Documented in a code comment in `src/backend/data/prisma/`: "A booking starts as pending/unpaid and is confirmed when its payment is verified." The deeper reason is not documented.

## Advantages
- The status shows the real payment state.

## Disadvantages and Trade-offs
- Until ADR-029, an unpaid booking held seats with no time limit. Since ADR-029, it holds no seats.

## Consequences
- The voucher and My bookings pages show one status from `status` and `paymentStatus`.

## Related Components
- `src/backend/data/prisma/`, `src/app/(member)/bookings/[id]/page.tsx`, `src/app/(member)/(shell)/my-bookings/page.tsx`

## References
- [Business logic](../../workflows/business-logic.md#booking-status)
