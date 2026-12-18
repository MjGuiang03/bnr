# ADR-011: Bookings start pending and unpaid, and are confirmed by payment verification

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature

## Context
A booking holds seats before payment.

## Options Considered
Not documented. Browser-storage mode still makes bookings as `confirmed` (old behavior in `src/shared/localStore/index.ts`).

## Decision
In database mode, `createBooking` sets `status = pending` and `paymentStatus = unpaid`. `updatePaymentReceiptStatus(..., 'verified')` sets `status = confirmed` and `paymentStatus = verified`.

## Rationale
Documented in a code comment in `src/backend/data/prisma/`: "A booking starts as pending/unpaid and is confirmed when its payment is verified." The deeper reason is not documented.

## Advantages
- The status shows the real payment state.

## Disadvantages and Trade-offs
- An unpaid booking holds seats with no time limit. No automatic release exists.

## Consequences
- The voucher and My bookings pages show one status from `status` and `paymentStatus`.

## Related Components
- `src/backend/data/prisma/`, `src/app/(member)/bookings/[id]/page.tsx`, `src/app/(member)/my-bookings/page.tsx`

## References
- [Business logic](../../workflows/business-logic.md#booking-status)
