# Database schema

Source of truth: `prisma/schema.prisma` and `prisma/migrations/`. Verified on 2026-12-18.

## General information

| Item | Value |
|---|---|
| Database system | PostgreSQL |
| Database name | Not fixed. `.env.example` uses `bnr_adventure` as an example. |
| Schema | `public` (from the example `DATABASE_URL`) |
| ORM | Prisma 7.10.1 (client generated to `src/generated/prisma`, `pg` driver adapter) |
| Tables | 14 |
| Enums | 1 (`UserRole`) |
| Primary keys | All tables use `id TEXT`. Prisma makes a CUID by default. `SystemConfig.id` default is `'default'`. |
| Timestamps | `TIMESTAMP(3)`. `updatedAt` columns are set by Prisma (`@updatedAt`), not by the database. |

> **NOTE:** Many date columns are `TEXT`, not `TIMESTAMP`. Examples: `Booking.date`, `DepartureBatch.departureDate`. The values are ISO strings (`YYYY-MM-DD` or full ISO time). See [ADR-006](../decisions/records/ADR-006-string-status-fields.md).

> **NOTE:** Status columns are `TEXT` with allowed values in code comments. The database does not check the values. The TypeScript types in `src/shared/types/index.ts` give the allowed values.

## Enum `UserRole`

| Value | Meaning |
|---|---|
| `USER` | Traveler. Default role. |
| `COORDINATOR` | Trip coordinator (staff). |
| `ADMIN` | Administrator. |

## Table `User`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `email` | TEXT | No | | Unique. Saved in lower case by `createUser`. |
| `name` | TEXT | No | | Display name |
| `password` | TEXT | Yes | | bcrypt hash |
| `phone` | TEXT | Yes | | |
| `emergencyContact` | TEXT | Yes | | Free text |
| `role` | `UserRole` | No | `USER` | |
| `emailVerified` | TIMESTAMP(3) | Yes | | Time of email verification |
| `avatar` | TEXT | Yes | | Image URL |
| `savedAdventureIds` | TEXT[] | Yes | `[]` | IDs of saved adventures. No foreign key. |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |
| `updatedAt` | TIMESTAMP(3) | No | Prisma | |

Indexes: `User_pkey` (`id`), `User_email_key` UNIQUE (`email`), `User_createdAt_idx` (`createdAt`).

## Table `Adventure`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key. Seed data uses fixed IDs (`1`, `2`, `3`, `mt-pulag`, `mt-tapulao`). |
| `title` | TEXT | No | | |
| `description` | TEXT | No | | |
| `imageUrl` | TEXT | No | | Cover photo |
| `images` | TEXT[] | Yes | `[]` | Gallery photos after the cover |
| `videoUrl` | TEXT | Yes | | One highlight video |
| `category` | TEXT | No | | For example `Hiking`, `Caving` |
| `price` | INTEGER | No | | Price for one joiner, in Philippine pesos |
| `duration` | INTEGER | No | | Length in minutes |
| `durationLabel` | TEXT | Yes | | Text for display, for example `2D/1N` |
| `maxParticipants` | INTEGER | No | | Default seat count for new departures |
| `difficulty` | TEXT | No | `'Moderate'` | `Easy`, `Moderate`, or `Hard` (TypeScript type) |
| `location` | TEXT | No | | Destination as free text |
| `includes` | TEXT[] | Yes | `[]` | Inclusions |
| `requirements` | TEXT[] | Yes | `[]` | Things to bring ("Packing checklist" in the admin forms). Also the checklist on the trip prep page. An open trip needs at least one. |
| `drivers` | JSONB | No | `[]` | `[{ name, phone, vehicle? }]`. Staff only: the RPC handler removes it for other users. |
| `pickupPoints` | JSONB | No | `[]` | `[{ place, time?, notes? }]`. Shown to travelers on the trip page, the voucher, and the trip prep page. An open trip needs at least one. |
| `jumpOff` | JSONB | No | `{}` | `{ place?, time?, notes? }`, the trailhead. Shown to travelers on the trip prep page. `{}` means not set. An open trip needs `place`. Migration `20261224200000_trip_jump_off`. |
| `featured` | BOOLEAN | No | `false` | |
| `active` | BOOLEAN | No | `true` | `false` hides it from travelers |
| `coordinatorId` | TEXT | No | | User ID of the coordinator. **No foreign key.** |
| `createdAt`, `updatedAt` | TIMESTAMP(3) | No | | |
| `deletedAt` | TIMESTAMP(3) | Yes | | Soft delete time. Set by `deleteAdventure`. Lists leave these trips out. [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md) |

## Table `DepartureBatch`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `adventureId` | TEXT | No | | FK to `Adventure.id`, ON DELETE CASCADE |
| `adventureTitle` | TEXT | No | | Copy of the title |
| `departureDate` | TEXT | No | | `YYYY-MM-DD` |
| `returnDate` | TEXT | No | | `YYYY-MM-DD` |
| `coordinatorId` | TEXT | No | | **No foreign key.** |
| `coordinatorName` | TEXT | No | | Copy of the name |
| `maxCapacity` | INTEGER | No | | Seat limit |
| `bookedSlots` | INTEGER | No | `0` | Seats taken by paid-for bookings (`holdsSeats`, ADR-029). Changed only through booking status and payment changes. |
| `price` | INTEGER | No | | Price for one joiner on this date |
| `status` | TEXT | No | `'open'` | `open`, `almost_full`, `sold_out`, `completed`, `cancelled` |
| `createdAt`, `updatedAt` | TIMESTAMP(3) | No | | |

Indexes: `DepartureBatch_adventureId_departureDate_idx` (`adventureId`, `departureDate`).

## Table `Booking`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `adventureId` | TEXT | No | | FK to `Adventure.id`, ON DELETE RESTRICT |
| `adventureTitle` | TEXT | No | | Copy of the title |
| `participantNames` | TEXT[] | Yes | `[]` | Joiner names |
| `participantCount` | INTEGER | No | `1` | Number of joiners |
| `price` | INTEGER | Yes | | **Total** for all joiners (unit price × count) |
| `date` | TEXT | No | | Departure date |
| `status` | TEXT | No | `'pending'` | `pending`, `confirmed`, `completed`, `cancelled` |
| `paymentStatus` | TEXT | Yes | `'unpaid'` | `unpaid`, `payment_submitted`, `verified`, `rejected` |
| `batchId` | TEXT | Yes | | FK to `DepartureBatch.id`, ON DELETE SET NULL |
| `checkedIn` | BOOLEAN | No | `false` | Check-in on the trip day |
| `waiverSigned` | BOOLEAN | No | `false` | `true` after a waiver is saved |
| `createdAt`, `updatedAt` | TIMESTAMP(3) | No | | |

Indexes: `Booking_userId_idx` (`userId`), `Booking_batchId_idx` (`batchId`), `Booking_createdAt_idx` (`createdAt`), `Booking_adventureId_idx` (`adventureId`), `Booking_status_paymentStatus_idx` (`status`, `paymentStatus`).

> **NOTE:** The schema comment for `status` lists only `confirmed`, `pending`, and `cancelled`. The code also uses `completed`.

## Table `PaymentReceipt`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `bookingId` | TEXT | No | | FK to `Booking.id`, ON DELETE CASCADE |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `adventureTitle` | TEXT | No | | Copy |
| `amount` | INTEGER | No | | Amount paid, in pesos |
| `paymentMethod` | TEXT | No | | `gcash`, `maya`, `bdo`, `bpi`, `bank_transfer` |
| `referenceNumber` | TEXT | No | | Reference from the e-wallet or bank |
| `receiptUrl` | TEXT | No | | R2 URL, or a `data:` URL if R2 is not set |
| `r2Key` | TEXT | Yes | | R2 object key |
| `notes` | TEXT | Yes | | |
| `status` | TEXT | No | `'submitted'` | `submitted`, `verified`, `rejected` |
| `rejectionReason` | TEXT | Yes | | |
| `submittedAt` | TIMESTAMP(3) | No | `now()` | |
| `verifiedAt` | TIMESTAMP(3) | Yes | | |

Indexes: `PaymentReceipt_bookingId_idx` (`bookingId`), `PaymentReceipt_status_submittedAt_idx` (`status`, `submittedAt`).

## Table `BookingWaiver`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `bookingId` | TEXT | No | | Unique. FK to `Booking.id`, ON DELETE CASCADE. One waiver for each booking. |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `participantName` | TEXT | No | | |
| `emergencyContactName` | TEXT | No | | |
| `emergencyContactPhone` | TEXT | No | | |
| `relationship` | TEXT | No | | |
| `medicalConditions` | TEXT | Yes | | The API saves `None` when empty |
| `allergies` | TEXT | Yes | | The API saves `None` when empty |
| `signedAt` | TIMESTAMP(3) | No | `now()` | Set again when the waiver is changed |

Indexes: `BookingWaiver_bookingId_key` UNIQUE (`bookingId`).

## Table `Review`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `bookingId` | TEXT | Yes | | Booking ID. **No foreign key.** |
| `adventureId` | TEXT | No | | FK to `Adventure.id`, ON DELETE CASCADE |
| `adventureTitle` | TEXT | No | | Copy |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `userName` | TEXT | No | | Copy |
| `rating` | INTEGER | No | | 1 to 5. The code limits the value; the database does not. |
| `comment` | TEXT | No | | |
| `summitDate` | TEXT | No | | `YYYY-MM-DD` |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |

Indexes: `Review_bookingId_key` UNIQUE (`bookingId`), `Review_adventureId_idx` (`adventureId`), `Review_userId_idx` (`userId`).

## Table `Video`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `title` | TEXT | No | | |
| `videoUrl` | TEXT | No | | Public URL |
| `r2Key` | TEXT | Yes | | R2 object key |
| `placement` | TEXT | No | `'landing'` | `landing` or `adventure` |
| `adventureId` | TEXT | Yes | | FK to `Adventure.id`, ON DELETE CASCADE. Set to `null` when `placement` is not `adventure`. |
| `active` | BOOLEAN | No | `true` | |
| `createdAt`, `updatedAt` | TIMESTAMP(3) | No | | |

## Table `Notification`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `userId` | TEXT | No | | User ID, or `all` for all users. **No foreign key.** |
| `title` | TEXT | No | | |
| `message` | TEXT | No | | |
| `type` | TEXT | No | | `booking`, `advisory`, `payment`, `coordinator` |
| `read` | BOOLEAN | No | `false` | |
| `linkUrl` | TEXT | Yes | | Path in the application |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |

Indexes: `Notification_userId_createdAt_idx` (`userId`, `createdAt`), `Notification_userId_read_idx` (`userId`, `read`), `Notification_announcementId_idx` (`announcementId`).

## Table `Announcement`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `title` | TEXT | No | | |
| `content` | TEXT | No | | |
| `coordinatorId` | TEXT | No | | User ID of the author. **No foreign key.** |
| `targetRole` | TEXT | No | `'all'` | `all`, `users`, `coordinators`, `admins` |
| `priority` | TEXT | No | `'low'` | `low`, `medium`, `high` |
| `startDate` | TEXT | No | | ISO time of creation |
| `endDate` | TEXT | No | | ISO time, 7 days after creation |
| `isRead` | BOOLEAN | No | `false` | One value for all users. Not used per user. |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |

## Table `SupportTicket`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `userName`, `userEmail` | TEXT | No | | Copies from the session |
| `bookingId` | TEXT | Yes | | **No foreign key.** |
| `subject` | TEXT | No | | |
| `message` | TEXT | No | | |
| `status` | TEXT | No | `'open'` | `open` or `resolved` |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |

Indexes: `SupportTicket_userId_createdAt_idx` (`userId`, `createdAt`).

## Table `AuditLog`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `actorId`, `actorName`, `actorRole` | TEXT | No | | From the session of the person who did the action |
| `action` | TEXT | No | | For example `Verified payment` |
| `category` | TEXT | No | | `booking`, `payment`, `schedule`, `user`, `adventure`, `settings` |
| `targetId` | TEXT | No | | ID of the changed record |
| `details` | TEXT | No | | |
| `timestamp` | TIMESTAMP(3) | No | `now()` | |

No foreign keys. The log stays when the user or the record is deleted.

Indexes: `AuditLog_timestamp_idx` (`timestamp`), `AuditLog_category_timestamp_idx` (`category`, `timestamp`).

## Table `SystemConfig`

One row only, with `id = 'default'`. `getSystemConfig` makes the row if it does not exist.

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `'default'` | Primary key |
| `organizationName`, `tagline`, `supportEmail`, `emergencyHotline` | TEXT | No | See schema | Contact details |
| `gcashName`, `gcashNumber`, `mayaName`, `mayaNumber` | TEXT | No | See schema | E-wallet accounts |
| `bdoAccountName`, `bdoAccountNumber`, `bpiAccountName`, `bpiAccountNumber` | TEXT | No | See schema | Bank accounts |
| `gcashQrUrl`, `mayaQrUrl`, `bdoQrUrl`, `bpiQrUrl` | TEXT | Yes | | QR images for the payment page |
| `enabledPaymentMethods` | TEXT[] | No | `{gcash}` | Channels shown on the payment page |
| `depositPercentage` | INTEGER | No | `50` | Deposit percent of the booking total |
| `cancellationPolicy` | TEXT | No | `''` | Policy text |
| `updatedAt` | TIMESTAMP(3) | No | Prisma | |

> **CAUTION:** The schema defaults for the account numbers look like real values. Replace them in **Admin → Platform settings** before you take real payments. Verify the values with the business owner.

## Table `AuthToken`

| Column | Type | Null | Default | Description |
|---|---|---|---|---|
| `id` | TEXT | No | `cuid()` | Primary key |
| `userId` | TEXT | No | | FK to `User.id`, ON DELETE CASCADE |
| `type` | TEXT | No | | `verify_email` or `reset_password` |
| `tokenHash` | TEXT | No | | Unique. SHA-256 hex of the raw token. |
| `expiresAt` | TIMESTAMP(3) | No | | 24 hours (verify) or 1 hour (reset) after creation |
| `usedAt` | TIMESTAMP(3) | Yes | | Set when used or replaced |
| `createdAt` | TIMESTAMP(3) | No | `now()` | |

Indexes: `AuthToken_tokenHash_key` UNIQUE (`tokenHash`), `AuthToken_userId_type_idx` (`userId`, `type`).

## Data validation

The database checks only types, `NOT NULL`, unique keys, and foreign keys.
All other validation is in the code. See [business logic](../workflows/business-logic.md#validation-rules).

## Data kept in the browser

All records are in PostgreSQL. The browser keeps only two `localStorage` keys: `bnr-current-user` (the signed-in profile, for display; the server never trusts it) and `bnr-packing-<bookingId>` (packing checklist ticks on that device).

## Related documents

- [Database relationships](database-relationships.md)
- [Database operations](database-operations.md)
- [Database decisions](../decisions/database-decisions.md)
