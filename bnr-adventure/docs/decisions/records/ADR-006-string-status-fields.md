# ADR-006: Text columns for statuses and dates

- Date: Unknown. Present in the first migration (2026-12-16).
- Status: Accepted (inferred from the schema)
- Category: Database

## Context
Bookings, batches, receipts, and other tables have status values. Some records have dates.

## Options Considered
Not documented. The schema uses a PostgreSQL enum for `UserRole` only.

## Decision
Statuses are `String` columns with allowed values in comments and TypeScript types. Trip dates (`Booking.date`, `DepartureBatch.departureDate`, `returnDate`, `Review.summitDate`, `Announcement.startDate`, `endDate`) are `String`.

## Rationale
Original reasoning not documented. Inference: the old `localStorage` data used strings.

## Advantages
- Easy match with the TypeScript types and the old data.
- New status values do not need a migration.

## Disadvantages and Trade-offs
- The database accepts any value.
- Date comparisons depend on the ISO string format.
- The schema comment for `Booking.status` misses `completed`.

## Consequences
- Validate status values in code.

## Related Components
- `prisma/schema.prisma`, `src/shared/types/index.ts`

## References
- [Database schema](../../database/database-schema.md)
