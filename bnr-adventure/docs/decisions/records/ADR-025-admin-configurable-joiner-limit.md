# ADR-025: Admin sets the joiner limit for one booking

- Date: 2026-12-18
- Status: Superseded by [ADR-028](ADR-028-joiner-limit-from-trip-seats.md) on 2026-12-18. The settings field and the column were removed before any deployment.
- Category: Feature

## Context
The booking form allowed 10 joiners at most. The server allowed 30. The two limits did not agree. See [KI-17](../../debugging/known-issues.md#ki-17).

## Options Considered
1. A fixed limit of 10 in the form and on the server.
2. A fixed limit of 30 in the form and on the server.
3. A limit that the admin sets.

## Decision
The admin sets the limit (option 3).

- New column `SystemConfig.maxJoinersPerBooking`, integer, default 10.
- Admin → Settings → **Booking rules** has a number field for it.
- `clampJoinerLimit` in `src/shared/config/joinerLimit.ts` keeps the value from 1 to 100. A missing or bad value gives 10.
- `updateSystemConfig` stores the clamped value.
- The booking form reads the limit and uses the lower of the limit and the seats left.
- `POST /api/bookings` checks the limit again. A larger booking gets HTTP 400 "Book up to N joiners at a time."

## Rationale
The developer answered "depends on the admin" on 2026-12-18. The default of 10 keeps the old booking-form limit. The range 1 to 100 is an author choice. It stops a value of 0 or a very large value.

## Advantages
- One limit for the browser and the server.
- The admin can change it without a code change.

## Disadvantages and Trade-offs
- `POST /api/bookings` reads `SystemConfig` on each booking. This adds one database query.

## Consequences
- Run migration `20261218120000_soft_delete_joiner_limit` before you deploy this code.
- The seats left on a departure can make the real limit lower.

## Related Components
- `prisma/schema.prisma` (`SystemConfig.maxJoinersPerBooking`)
- `src/shared/config/joinerLimit.ts`, `src/backend/data/prisma/systemConfig.ts`, `src/backend/data/prisma/shared.ts` (removed by ADR-028; these paths no longer hold the joiner limit)
- `src/app/api/bookings/route.ts`, `src/frontend/components/bookings/BookingForm.tsx`, `src/app/admin/settings/page.tsx`

## References
- [Booking management](../../modules/booking-management.md)
- [Admin management](../../modules/admin-management.md)
