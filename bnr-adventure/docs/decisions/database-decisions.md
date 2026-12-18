# Database decisions

| ADR | Decision | Status |
|---|---|---|
| [ADR-004](records/ADR-004-postgresql-with-prisma.md) | PostgreSQL with Prisma | Accepted |
| [ADR-005](records/ADR-005-denormalized-snapshot-fields.md) | Copied titles and names in child records | Accepted (inferred) |
| [ADR-006](records/ADR-006-string-status-fields.md) | Text columns for statuses and trip dates | Accepted (inferred) |
| [ADR-020](records/ADR-020-cascade-delete-relations.md) | Cascade delete on most foreign keys | Partly superseded by ADR-024 |
| [ADR-024](records/ADR-024-soft-delete-adventures.md) | Soft delete for adventures (`deletedAt`) | Accepted |
| [ADR-016](records/ADR-016-hashed-one-time-email-tokens.md) | Token hashes in `AuthToken` | Accepted |

## Implementation details that are not recorded decisions

| Fact | Note |
|---|---|
| CUID text primary keys | Prisma default `cuid()` |
| `DepartureBatch.bookedSlots` is a stored counter | Not calculated from bookings |
| `User.savedAdventureIds` is an array, not a join table | Reason not documented |
| `SystemConfig` is one row with `id = 'default'` | Made on first read |
| Indexes only on `Booking.userId`, `Booking.batchId`, `Notification.userId`, `AuthToken(userId, type)`, and unique keys | Added in migration `20261216130424` and `20261216133849` |
| Some ID columns have no foreign key | See [relationships](../database/database-relationships.md#links-with-no-foreign-key) |

See [database schema](../database/database-schema.md).
