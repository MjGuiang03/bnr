# Database relationships

Source: `prisma/schema.prisma` and the `AddForeignKey` statements in `prisma/migrations/`. Verified on 2026-12-18.

## Entity relationship diagram

The diagram shows only real foreign keys. Dotted notes below the diagram show ID links that have no foreign key.

```mermaid
erDiagram
  User ||--o{ Booking : "makes"
  User ||--o{ PaymentReceipt : "submits"
  User ||--o{ Review : "writes"
  User ||--o{ BookingWaiver : "signs"
  User ||--o{ SupportTicket : "opens"
  User ||--o{ AuthToken : "owns"

  Adventure ||--o{ DepartureBatch : "has"
  Adventure ||--o{ Booking : "is booked in"
  Adventure ||--o{ Review : "gets"
  Adventure ||--o{ Video : "has"

  DepartureBatch |o--o{ Booking : "holds seats for"

  Booking ||--o{ PaymentReceipt : "has"
  Booking ||--o| BookingWaiver : "has"

  User {
    text id PK
    text email UK
    UserRole role
  }
  Adventure {
    text id PK
    int price
    bool active
    text coordinatorId "no FK"
  }
  DepartureBatch {
    text id PK
    text adventureId FK
    int maxCapacity
    int bookedSlots
    text status
  }
  Booking {
    text id PK
    text userId FK
    text adventureId FK
    text batchId FK "nullable"
    int price "total"
    text status
    text paymentStatus
  }
  PaymentReceipt {
    text id PK
    text bookingId FK
    text userId FK
    text status
  }
  BookingWaiver {
    text id PK
    text bookingId FK,UK
    text userId FK
  }
  Review {
    text id PK
    text adventureId FK
    text userId FK
    text bookingId "no FK"
  }
  Video {
    text id PK
    text adventureId FK "nullable"
  }
  SupportTicket {
    text id PK
    text userId FK
    text bookingId "no FK"
  }
  AuthToken {
    text id PK
    text userId FK
    text tokenHash UK
  }
```

Tables with no relations: `Notification`, `Announcement`, `AuditLog`, `SystemConfig`.

## Foreign keys and delete behavior

| Child column | Parent | ON DELETE | ON UPDATE |
|---|---|---|---|
| `Booking.userId` | `User.id` | CASCADE | CASCADE |
| `Booking.adventureId` | `Adventure.id` | RESTRICT | CASCADE |
| `Booking.batchId` | `DepartureBatch.id` | RESTRICT | CASCADE |
| `DepartureBatch.adventureId` | `Adventure.id` | CASCADE | CASCADE |
| `PaymentReceipt.bookingId` | `Booking.id` | CASCADE | CASCADE |
| `PaymentReceipt.userId` | `User.id` | CASCADE | CASCADE |
| `BookingWaiver.bookingId` | `Booking.id` | CASCADE | CASCADE |
| `BookingWaiver.userId` | `User.id` | CASCADE | CASCADE |
| `Review.adventureId` | `Adventure.id` | CASCADE | CASCADE |
| `Review.userId` | `User.id` | CASCADE | CASCADE |
| `Video.adventureId` | `Adventure.id` | CASCADE | CASCADE |
| `SupportTicket.userId` | `User.id` | CASCADE | CASCADE |
| `AuthToken.userId` | `User.id` | CASCADE | CASCADE |

### Effect of a delete

The admin UI does not delete adventure rows. `deleteAdventure` sets `Adventure.deletedAt` (soft delete, [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md)). Migration `20261218000000_idempotency_ratelimit_restrict` set the `Booking` foreign keys to `RESTRICT`.

The diagram shows what the database does if you delete a row by hand (for example in Prisma Studio).

> **WARNING:** A manual delete of an adventure that has bookings fails (RESTRICT). A manual delete of an adventure with no bookings also deletes its departure batches, reviews and videos.

```mermaid
flowchart TD
  A[Delete Adventure by hand] --> X{Has bookings?}
  X -- Yes --> Y[Delete refused: RESTRICT]
  X -- No --> B[DepartureBatch rows deleted]
  X -- No --> D[Review rows deleted]
  X -- No --> E[Video rows deleted]
  H[Delete DepartureBatch by hand] --> Z{Has bookings?}
  Z -- Yes --> Y
  Z -- No --> I[Batch deleted]
  C[Delete Booking by hand] --> F[PaymentReceipt rows deleted]
  C --> G[BookingWaiver rows deleted]
```

The application has no function to delete a user. A delete in the database tool (for example Prisma Studio) removes the user's bookings, receipts, waivers, reviews, tickets, and tokens.

## Links with no foreign key

These columns hold IDs, but the database does not check them.

| Column | Points to | Effect |
|---|---|---|
| `Adventure.coordinatorId` | `User.id` | Can point to a user that does not exist. |
| `DepartureBatch.coordinatorId` | `User.id` | Same. `coordinatorName` is a copy. |
| `Review.bookingId` | `Booking.id` | The REST endpoint checks ownership. The database does not check existence. |
| `SupportTicket.bookingId` | `Booking.id` | Not checked. |
| `Notification.userId` | `User.id` or the value `all` | `all` means all users. |
| `Announcement.coordinatorId` | `User.id` | Not checked. |
| `AuditLog.actorId`, `AuditLog.targetId` | Any record | Not checked. The log stays after deletes. |
| `User.savedAdventureIds[]` | `Adventure.id` | IDs of deleted adventures stay in the array. |

## Copied (denormalized) fields

Some tables keep a copy of a value from another table. The copy does not change when the source changes.

| Copy | Source |
|---|---|
| `Booking.adventureTitle`, `DepartureBatch.adventureTitle`, `PaymentReceipt.adventureTitle`, `Review.adventureTitle` | `Adventure.title` |
| `DepartureBatch.coordinatorName` | `User.name` |
| `Review.userName`, `SupportTicket.userName`, `SupportTicket.userEmail` | `User` |
| `AuditLog.actorName`, `AuditLog.actorRole` | Session at the time of the action |

See [ADR-005](../decisions/records/ADR-005-denormalized-snapshot-fields.md).

## Counters

`DepartureBatch.bookedSlots` is a counter. It is not calculated from the bookings.

- `createBooking` adds the joiner count in a transaction.
- `updateBookingStatus` subtracts the joiner count when a booking changes to `cancelled`.
- `updateDepartureBatch` ignores `bookedSlots` from the caller.

If you change bookings directly in the database, the counter can become incorrect. See [troubleshooting](../debugging/troubleshooting.md#seat-count-is-incorrect).
