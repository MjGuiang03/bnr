# ADR-012: Travelers cannot cancel a paid booking themselves

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature

## Context
A paid booking can need a refund or a transfer to another joiner.

## Options Considered
Not documented.

## Decision
The owner can set only `cancelled`, and only when `paymentStatus` is not `verified`. Staff can set any status.

## Rationale
Documented in the error message in `src/app/api/bookings/[id]/route.ts` and `src/app/api/rpc/route.ts`: "Paid bookings are cancelled through support so we can arrange a refund or transfer."

## Advantages
- Refunds and transfers follow the cancellation policy with a person in the loop.

## Disadvantages and Trade-offs
- No traveler UI to cancel even an unpaid booking. The API allows it.
- Support tickets have no admin page (KI-03).

## Consequences
- Cancellation of paid bookings is a staff task.

## Related Components
- `src/app/api/bookings/[id]/route.ts`, `src/app/api/rpc/route.ts`

## References
- [Booking module](../../modules/booking-management.md#cancellation)
