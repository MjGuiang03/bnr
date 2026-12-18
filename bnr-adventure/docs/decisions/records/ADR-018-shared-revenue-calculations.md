# ADR-018: Shared revenue calculations

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature

## Context
The dashboard and the reports page both show revenue.

## Options Considered
Not documented.

## Decision
Put revenue rules in `src/shared/lib/revenue.ts`. Paid = `confirmed` or `completed`. Total = `booking.price` (already the full total). Unpriced bookings are counted, not guessed.

## Rationale
Documented in code comments in `src/shared/lib/revenue.ts`: "Revenue maths shared by the admin dashboard and reports, so both pages always agree." and "Never multiply it by the joiner count again." and "A booking without a price returns null so it can be reported as unpriced, not guessed."

## Advantages
- One definition of revenue.

## Disadvantages and Trade-offs
- Revenue is booking value, not money received. A deposit-only booking counts in full.

## Consequences
- New revenue views must use these functions.

## Related Components
- `src/shared/lib/revenue.ts`, `src/app/admin/page.tsx`, `src/app/admin/reports/page.tsx`

## References
- [Administration module](../../modules/admin-management.md#7-revenue-rules-srcsharedlibrevenuets)
