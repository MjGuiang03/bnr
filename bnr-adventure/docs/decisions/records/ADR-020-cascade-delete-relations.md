# ADR-020: Foreign keys with cascade delete

- Date: First migration `20261216130053_init` (2026-12-16).
- Status: Partly superseded by [ADR-024](ADR-024-soft-delete-adventures.md) (2026-12-18) for adventures. Still accepted (inferred from the schema) for the other relations.
- Category: Database

## Context
Child records depend on users, adventures, and bookings.

## Options Considered
Not documented.

## Decision
Most foreign keys use `ON DELETE CASCADE`. `Booking.batchId` uses `ON DELETE SET NULL`.

Later changes (do not edit the decision above; read these with it):
- Migration `20261218000000_idempotency_ratelimit_restrict` changed `Booking.adventureId` and `Booking.batchId` to `ON DELETE RESTRICT`. Original reasoning not documented in an ADR. The code comment says bookings "hold payment records".
- [ADR-024](ADR-024-soft-delete-adventures.md): adventures are soft-deleted. The cascade from `Adventure` no longer runs in normal use.

## Rationale
Original reasoning not documented. The Prisma schema sets `onDelete: Cascade` on each relation by hand, so the choice was explicit. The reason is unknown.

## Advantages
- No orphan rows.

## Disadvantages and Trade-offs
- Deleting an adventure deletes bookings and payment history (KI-05).

## Consequences
- Use `active = false` to hide adventures.

## Related Components
- `prisma/schema.prisma`, [Database relationships](../../database/database-relationships.md)

## References
- Migration SQL
