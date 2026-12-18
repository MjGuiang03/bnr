# ADR-005: Copied (denormalized) fields in records

- Date: Unknown. Present in the first migration (2026-12-16).
- Status: Accepted (inferred from the schema)
- Category: Database

## Context
Records such as bookings and receipts show the adventure title and user name.

## Options Considered
Not documented.

## Decision
Copy some values into child records: `adventureTitle` in `Booking`, `DepartureBatch`, `PaymentReceipt`, `Review`; `coordinatorName` in `DepartureBatch`; `userName`, `userEmail` in `Review` and `SupportTicket`; actor fields in `AuditLog`.

## Rationale
Original reasoning not documented. Inference: the shapes match the old `localStorage` data, where joins were not possible. The comment in `src/backend/data/prisma/` says "Function names and return shapes match the old localStorage helpers". This is an inference.

## Advantages
- Lists show names without joins.
- Records keep the name at the time of the event.

## Disadvantages and Trade-offs
- A renamed adventure keeps the old title in old bookings.
- More columns to keep correct.

## Consequences
- Do not use the copied fields as the source of truth for the current title or name.

## Related Components
- [Database relationships](../../database/database-relationships.md#copied-denormalized-fields)

## References
- `prisma/schema.prisma`
