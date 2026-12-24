# Database operations

All database operations are in `src/backend/data/prisma/`.
Some authentication routes use `prisma` directly (see the [last section](#direct-prisma-use-outside-the-data-layer)).

## Prisma Client

`src/backend/db/prisma.ts` makes one `PrismaClient`.

- In development, the client is kept on `globalThis`. This stops hot reload from making many connections.
- Log level: `error` and `warn` in development, `error` in production.

## Output conversion

All read functions pass rows through `out()`:

- `Date` values become ISO strings.
- `null` values are removed (they become `undefined`).

`publicUser()` also removes the `password` column. Only `getUserForLogin` returns the password hash.

## Input filter

Create and update functions use `pick()` with a list of allowed fields. Other fields in the input are ignored.

| List | Allowed fields |
|---|---|
| `ADVENTURE_FIELDS` | `title`, `description`, `imageUrl`, `images`, `videoUrl`, `category`, `price`, `duration`, `durationLabel`, `maxParticipants`, `difficulty`, `location`, `includes`, `requirements`, `featured`, `active`, `coordinatorId` |
| `BATCH_FIELDS` | `adventureId`, `adventureTitle`, `departureDate`, `returnDate`, `coordinatorId`, `coordinatorName`, `maxCapacity`, `bookedSlots`, `price`, `status` (`bookedSlots` is then deleted) |
| `CONFIG_FIELDS` | All `SystemConfig` columns except `id` and `updatedAt` |
| `VIDEO_FIELDS` | `title`, `videoUrl`, `r2Key`, `placement`, `adventureId`, `active` |
| `updateUser` | `name`, `phone`, `emergencyContact`, `avatar`, and `password` (hashed) |

## Functions by table

### Adventure

| Function | Operation | Notes |
|---|---|---|
| `getAllAdventures(activeOnly = true)` | `findMany`, order `createdAt` ascending | Filter `active = true` when `activeOnly` |
| `getAdventureById(id)` | `findUnique` | |
| `createAdventure(adventure, userId)` | `create` | `coordinatorId` falls back to `userId` |
| `updateAdventure(id, updates)` | `update` | Returns `null` on any error |
| `deleteAdventure(id)` | `updateMany` | Soft delete: sets `deletedAt`, `active = false`, `featured = false`. [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md) |
| `getAdventureAdminView(id)` | `findUnique` trip, `findMany` departures (by date), `findMany` bookings not cancelled (newest first, with the user's name, email, phone, emergency contact) | Three queries at once |
| `getAdventureOptions()` | `findMany` with `select` (`id`, `title`) | The same trips and order as `getAllAdventures(false)` |

### User

| Function | Operation | Notes |
|---|---|---|
| `getAllUsers()` | `findMany`, order `createdAt` ascending | No password |
| `listUsers({ role, q, page })` | `findMany` (25 rows, `skip`), `count`, `groupBy` role | No password. `q`: name or email `contains`, case insensitive |
| `getStaffOptions()` | `findMany` where role is `ADMIN` or `COORDINATOR`, order `createdAt` ascending | `id`, `name`, `role` only |
| `getUserById(id)` | `findUnique` | No password |
| `getUserByEmail(email)` | `findFirst`, email equals, case insensitive | |
| `getUserForLogin(email)` | `findFirst`, case insensitive | **Returns the password hash.** Only for login. |
| `createUser(name, email, password, phone?, emergencyContact?, role?)` | `create` | Trims name. Lower-cases email. Hashes password. Role default `USER`. |
| `updateUser(id, data)` | `update` | Allowed fields only |
| `updateUserRole(id, role)` | `updateMany` | Returns `true` if a row changed |
| `getUserStats(id)` | Reads bookings | `totalBookings`, `completedTrips` |
| `getSavedAdventureIds(id)` | `findUnique` select `savedAdventureIds` | |
| `toggleSavedAdventure(id, adventureId)` | Read, then `update` | Adds or removes the ID. Not in a transaction. |

### Booking

| Function | Operation | Notes |
|---|---|---|
| `createBooking(userId, adventureId, _title, names, date, _price?, batchId?)` | **Transaction** | See [below](#transaction-createbooking). `_title` and `_price` are ignored. |
| `getBookingById(id)` | `findUnique` | |
| `getAllBookings()` | `findMany`, order `createdAt` descending | |
| `getBookingsByUser(userId)` | `findMany` where `userId` | |
| `updateBookingStatus(id, status)` | **Transaction** | Frees seats when the new status is `cancelled` |
| `toggleBookingCheckIn(id, checkedIn)` | `updateMany` | |

### PaymentReceipt

| Function | Operation | Notes |
|---|---|---|
| `getAllPaymentReceipts()` | `findMany`, order `submittedAt` descending | |
| `getPaymentReceiptById(id)` | `findUnique` | |
| `getPaymentReceiptsByBookingId(id)` | `findMany` | |
| `createPaymentReceipt(data)` | `create`, then `booking.update`, then `notification.createMany` | Takes `userId` and `adventureTitle` from the booking, not from the input. Not in a transaction. |
| `updatePaymentReceiptStatus(id, status, reason?)` | `update`, then `booking.update`, then `createNotification` | Not in a transaction. |

### DepartureBatch

| Function | Operation | Notes |
|---|---|---|
| `getAllDepartureBatches()` | `findMany`, order `departureDate` ascending | |
| `getDepartureBatchById(id)` | `findUnique` | |
| `getDepartureBatchesByAdventure(adventureId)` | `findMany` | |
| `createDepartureBatch(data)` | `create` with `bookedSlots = 0` | |
| `updateDepartureBatch(id, updates)` | `update` | Ignores `bookedSlots`. Does not recalculate `status`. |
| `deleteDepartureBatch(id)` | `deleteMany` | Bookings stay with `batchId = NULL` |

### Other tables

| Function | Operation | Notes |
|---|---|---|
| `getAllNotifications(userId?)` | `findMany` where `userId`, newest first, max 200 | No `userId`: all rows |
| `listNotifications(userId, { type, page })` | `findMany` (25 rows, `skip`), `groupBy` type, `count` unread | Leaves out `dedupeKey` |
| `createNotification(n)` | `create` | |
| `getNotificationById(id)` | `findUnique` | |
| `markNotificationAsRead(id)` | `updateMany` | |
| `markAllNotificationsAsRead(userId)` | `updateMany` where `userId`, unread | |
| `createAnnouncement(title, content, targetRole, priority, coordinatorId)` | `create` | `endDate` = now + 7 days. The RPC handler then copies it to the inbox of each targeted user (`src/backend/services/notify.ts`). |
| `getAllAnnouncements()`, `deleteAnnouncement(id)` | `findMany`, `deleteMany` | |
| `getAllWaivers()`, `getWaiverByBookingId(id)` | `findMany`, `findUnique` | |
| `getDepartureManifest(batchId)` | `findUnique` departure, then `findMany` bookings not cancelled where `batchId`, or no departure and the same trip; newest first, with 4 waiver fields | |
| `submitWaiver(data)` | `upsert` on `bookingId`, then `booking.update(waiverSigned = true)` | Not in a transaction |
| `getAllReviews(adventureId?)`, `createReview(data)` | `findMany`, `create` | Rating limited to 1–5. Invalid rating becomes 5. |
| `getAllAuditLogs()`, `createAuditLog(data)` | `findMany` max 500, `create` | |
| `listAuditLogs({ category, q, page })` | `findMany` (25 rows, `skip`), `count` | `q`: actor, action, details or target ID `contains`, case insensitive |
| `exportAuditLogsCsv({ category, q })` | `findMany`, max 10,000 | Same filter as `listAuditLogs` |
| `getSystemConfig()` | `findUnique` on `id = 'default'` | Makes the row (`createMany`, `skipDuplicates`) only if it is missing |
| `updateSystemConfig(updates)` | `upsert` | Rounds `depositPercentage` |
| `getAllSupportTickets(userId?)`, `createSupportTicket(data)`, `resolveSupportTicket(id)` | `findMany`, `create` + admin notifications, `updateMany` | |
| `getAllVideos(filters?)`, `createVideo`, `updateVideo`, `deleteVideo` | Video CRUD | `getAllVideos`, `createVideo` and `updateVideo` add `adventureTitle` from a join |

## Transaction: `createBooking`

This is the most important database operation. It uses `prisma.$transaction` with an interactive callback.

```mermaid
flowchart TD
  S[Start transaction] --> A{Adventure exists<br/>and active?}
  A -- No --> E1[Throw: This adventure is no longer available.]
  A -- Yes --> B{batchId given?}
  B -- No --> P1[unit price = adventure.price<br/>date = input date]
  B -- Yes --> C{Batch exists and<br/>belongs to adventure?}
  C -- No --> E2[Throw: That departure no longer exists.]
  C -- Yes --> D{Batch status cancelled<br/>or completed?}
  D -- Yes --> E3[Throw: That departure is closed.]
  D -- No --> F{bookedSlots + count<br/>> maxCapacity?}
  F -- Yes --> E4[Throw: Only N slots left / sold out]
  F -- No --> G[Update batch bookedSlots and status]
  G --> P2[unit price = batch.price or adventure.price<br/>date = batch.departureDate]
  P1 --> H[Create booking<br/>price = unit price x count<br/>status pending, paymentStatus unpaid]
  P2 --> H
  H --> I[Commit]
```

> **NOTE:** The transaction uses the default isolation level of PostgreSQL (Read Committed). Two requests at the same time can read the same `bookedSlots` value. Prisma does not lock the row here. Overbooking is possible under high load. **Not verified** by a test. See [KI-15](../debugging/known-issues.md#ki-15).

## Batch status calculation

`batchStatus(booked, max, current)` in `src/backend/data/prisma/`:

| Condition | Result |
|---|---|
| `current` is `completed` or `cancelled` | Keep `current` |
| `booked >= max` | `sold_out` |
| `booked >= max * 0.8` | `almost_full` |
| other | `open` |

## Direct Prisma use outside the data layer

| File | Operation |
|---|---|
| `src/backend/auth/tokens.ts` | `authToken.updateMany`, `create`, `findUnique` |
| `src/app/api/auth/password/route.ts` | `user.findUnique`, `user.update` |
| `src/app/api/auth/forgot-password/route.ts` | `user.findFirst` |
| `src/app/api/auth/reset-password/route.ts` | `user.update` |
| `src/app/api/auth/send-verification/route.ts` | `user.findUnique` |
| `src/app/api/auth/verify-email/route.ts` | `user.update` |

## Migrations

| Migration | Date | Change |
|---|---|---|
| `20261216130053_init` | 2026-12-16 | All tables except `AuthToken`. Enum `UserRole`. Unique indexes on `User.email` and `BookingWaiver.bookingId`. All foreign keys. |
| `20261216130424_qr_codes_review_booking_indexes` | 2026-12-16 | `Review.bookingId`. `SystemConfig` QR URL columns. `cancellationPolicy` default `''`. Indexes on `Booking.userId`, `Booking.batchId`, `Notification.userId`. |
| `20261216133849_email_auth_tokens` | 2026-12-16 | `User.emailVerified`. Table `AuthToken` with 2 indexes and 1 foreign key. |
| `20261217090000_adventure_gallery` | 2026-12-17 | `Adventure.images`. This file was written by hand (it has a comment and a different style). **Not verified** if `prisma migrate dev` made it. |

> **NOTE:** The migration folders are not committed to git (status `??` on 2026-12-18).

### Procedure: apply migrations

1. Back up the database. See [backup and recovery](../deployment/backup-and-recovery.md).
2. Run `npx prisma migrate status` to see the migrations that are not applied.
3. Run `npx prisma migrate deploy`.
4. Run `npx prisma generate` if the client is old.

## Important queries

| Purpose | Prisma call | File |
|---|---|---|
| Find a user by email, case insensitive | `prisma.user.findFirst({ where: { email: { equals, mode: 'insensitive' } } })` | `src/backend/data/prisma/` |
| All notifications for one user, with broadcasts | `prisma.notification.findMany({ where: { userId: { in: [userId, 'all'] } }, take: 200 })` | `src/backend/data/prisma/` |
| All admins (to notify) | `prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } })` | `src/backend/data/prisma/` |
| Claim a token one time | `prisma.authToken.updateMany({ where: { id, usedAt: null }, data: { usedAt } })` | `src/backend/auth/tokens.ts` |
