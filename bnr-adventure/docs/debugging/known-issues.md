# Known issues

The author found these issues by reading the source code on 2026-12-18. No issue was reproduced at runtime, unless the entry says so. Each entry says what is **verified** in code and what is **not verified**.

Severity: **High** = data loss, security, or wrong money values. **Medium** = wrong behavior that users see. **Low** = maintenance or small effect.

| ID | Title | Severity | Area |
|---|---|---|---|
| [KI-01](#ki-01) | Browser-storage mode has two data copies that differ (fixed 2026-12-24) | Fixed | Data mode |
| [KI-02](#ki-02) | Read state of broadcast notifications is not saved (fixed 2026-12-19) | Fixed | Notifications |
| [KI-03](#ki-03) | No admin page for support tickets (fixed 2026-12-24) | Fixed | Support |
| [KI-04](#ki-04) | Coordinator role has no UI | Medium | Roles |
| [KI-05](#ki-05) | Adventure delete removes bookings and payments (fixed 2026-12-18) | Fixed | Data |
| [KI-06](#ki-06) | `next.config.js` has old routes and a wildcard image host | Low | Config |
| [KI-07](#ki-07) | RPC functions skip REST validation | Medium | API |
| [KI-08](#ki-08) | Receipt images saved as data URLs in the database | Medium | Payments |
| [KI-09](#ki-09) | Unused packages and code | Low | Maintenance |
| [KI-10](#ki-10) | README is out of date | Low | Docs |
| [KI-11](#ki-11) | No ESLint configuration (fixed 2026-12-24) | Fixed | Tools |
| [KI-12](#ki-12) | Password change fails in browser-storage mode (fixed 2026-12-24) | Fixed | Auth |
| [KI-13](#ki-13) | Server does not check the paid amount | Medium | Payments |
| [KI-14](#ki-14) | Role changes do not apply to current sessions | Medium | Security |
| [KI-15](#ki-15) | Possible overbooking under parallel requests | Medium | Booking |
| [KI-16](#ki-16) | Batch status not updated when capacity changes | Low | Schedules |
| [KI-17](#ki-17) | Joiner limit differs between browser and server (fixed 2026-12-18) | Fixed | Booking |
| [KI-18](#ki-18) | Review rules are weak and reviews are not shown (fixed 2026-12-24) | Fixed | Reviews |
| [KI-19](#ki-19) | No rate limit on login and password reset | Medium | Security |
| [KI-20](#ki-20) | Demo accounts with plain-text passwords (fixed 2026-12-24) | Fixed | Security |
| [KI-21](#ki-21) | Migrations and many source files are not committed | High | Repository |
| [KI-22](#ki-22) | Media routes return raw error text | Low | API |
| [KI-23](#ki-23) | Multi-step writes without a transaction | Low | Data |
| [KI-24](#ki-24) | Some admin actions are not audited | Low | Audit |
| [KI-25](#ki-25) | Reviews are saved two times in database mode (fixed) | Fixed | Reviews |
| [KI-26](#ki-26) | Reactivated cancelled booking does not take seats (fixed 2026-12-24) | Fixed | Booking |

---

## KI-01

**Browser-storage mode has two data copies that differ**

- **Status:** Fixed on 2026-12-24. Browser-storage mode was removed ([ADR-032](../decisions/records/ADR-032-database-only.md)).
- **Old problem:** In browser-storage mode, pages used `localStorage` and API routes used a separate copy in server memory. A user who registered could not log in after a server restart, and admin pages did not show bookings from another browser.
- **Fix:** All data is in PostgreSQL. `src/frontend/data/client.ts` re-exports `rpc.ts`, and `src/backend/data/index.ts` re-exports `prisma/`. `src/shared/localStore/` no longer exists.
- **Verification:** Typecheck passes with the folder deleted.

## KI-02

**Read state of broadcast notifications is not saved**

- **Status:** Fixed on 2026-12-19. Needs migration `20261219000000_notification_delivery`.
- **Old problem:** A notification with `userId = 'all'` had one `read` column for all users. RPC `markNotificationAsRead` returned `true` for `all` rows and saved nothing, so announcements came back unread after a reload.
- **Fix:** `notify.announcementPublished` copies each announcement to one row per targeted user, linked by `announcementId` (deleted with the announcement). The migration copies old `all` rows to every user and deletes them. No code reads `userId = 'all'` any more.
- **Files:** `src/backend/services/notify.ts`, `src/backend/data/prisma/notifications.ts`, `src/app/api/rpc/route.ts`, `prisma/schema.prisma`
- **Verification:** Mark an announcement read. Reload. It stays read. Checked against a local database on 2026-12-19.

## KI-03

**No admin page for support tickets**

- **Status:** Fixed on 2026-12-24. `/admin/support` lists tickets (open first, oldest at the top, with how long each has waited), links to the related booking, opens an email reply, and marks tickets resolved, which notifies the traveler. The admins' "New support inquiry" notification links to it.

- **Problem:** Admins cannot see or resolve tickets in the UI.
- **Cause (verified):** No admin page calls `getAllSupportTickets` or `resolveSupportTicket`. Admins get only a notification with the subject.
- **Files:** `src/app/(member)/(shell)/support/page.tsx`, `src/app/api/rpc/route.ts`
- **Solution:** Add an admin support page. Not implemented.

## KI-04

**Coordinator role has no UI**

- **Problem:** A `COORDINATOR` cannot open `/admin/*`. No other staff page exists.
- **Cause (verified):** `src/proxy.ts` sends any role that is not `ADMIN` to `/home`. The RPC layer gives coordinators staff access (all bookings, waivers, users, check-in, announcements).
- **Effect:** The coordinator role has API permissions but no screen. The old `README.md` lists coordinator features that do not exist.
- **Solution:** Decide what coordinators must do. Then add pages, or change the middleware. A developer must confirm the intent.

## KI-05

**Adventure delete removes bookings and payments**

- **Status:** Fixed on 2026-12-18 by [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md). Needs migration `20261218120000_soft_delete_adventures`.
- **Old problem:** `deleteAdventure` did a hard delete. The foreign keys used `ON DELETE CASCADE`. All departure batches, bookings, payment receipts, waivers, reviews, and videos of the adventure were deleted.
- **Step 1:** Migration `20261218000000_idempotency_ratelimit_restrict` changed the `Booking` foreign keys to `ON DELETE RESTRICT`. `deleteAdventure` then refused a trip with bookings.
- **Step 2 (fix):** `deleteAdventure` now sets `Adventure.deletedAt` and `active = false`. The row and its history stay.
- **Still open:** The admin pages have no restore button.
- **Files:** `src/backend/data/prisma/adventures.ts`, `prisma/schema.prisma`

## KI-06

**`next.config.js` has old routes and a wildcard image host**

- **Verified:** `headers()` sets cache headers for `/api/adventures` and `/api/videos`. These route files are deleted in the working tree.
- **Verified:** `images.remotePatterns` includes `hostname: '**'` for `https`. Next.js image optimization then accepts any https host.
- **Effect:** The headers do nothing. The wildcard lets the image optimizer fetch any https image. The risk level is **not verified**.
- **Solution:** Remove the old header entries. Limit the image hosts to the R2 domain and the sample hosts.

## KI-07

**RPC functions skip REST validation**

- **Verified:** RPC `createPaymentReceipt` does not check `amount`, `paymentMethod`, `referenceNumber`, or the `verified` state. Since 2026-12-18 it checks `receiptUrl` and `r2Key` with `resolveReceiptUpload` ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)) and stores the booking owner as `userId`. RPC `createReview` does not check the booking owner or a non-empty comment. RPC `submitWaiver` does not check the required fields.
- **Effect:** A logged-in user can call `/api/rpc` directly and save data that the REST route refuses. Only for own bookings.
- **Solution:** Move the validation into `src/backend/data/prisma/`, so both paths use it.

## KI-08

**Receipt images saved as data URLs in the database**

- **Verified:** If the presign or the R2 upload fails, the payment page saves the image as a base64 `data:` URL in `receiptUrl`. The settings page does the same for QR images.
- **Effect:** Large text values in `PaymentReceipt` and `SystemConfig`. `getSystemConfig` is public and is called by many pages. Large rows make these calls slow. **Not verified.**
- **Solution:** Set R2 in production. For receipts, set `R2_PRIVATE_BUCKET_NAME` ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)). Optionally refuse the fallback in production.
- **Partly fixed (2026-12-24):** Receipt queries no longer load the image, and pages open it through `GET /api/media/receipt?id=`. QR images in `SystemConfig` can still be data URLs; settings reads are cached ([ADR-033](../decisions/records/ADR-033-caching-swr-and-next-data-cache.md)), but each cached copy still carries them.

## KI-09

**Unused packages and code**

- **Verified unused:** packages `jsonwebtoken`, `@types/jsonwebtoken`, `react-hook-form`, `zod`, `@hookform/resolvers`. Functions `hasPermission`, `isDatabaseConfigured`, `getCoordinatorStats`. Folder `types/` at the application root.
- **Solution:** Remove them in a separate change. Test the build after.

## KI-10

**README is out of date**

- **Verified:** `bnr-adventure/README.md` names `Navbar.tsx`, `api/adventures/`, and coordinator features that do not exist. The root `README.md` is a copy.
- **Partly fixed (2026-12-24):** The setup steps, tech stack and folder layout are current, and the demo accounts were removed. The page list, API list and limitations are still out of date.
- **Solution:** Replace it with a short README that links to `docs/README.md`.

## KI-11

**No ESLint configuration**

- **Status:** Fixed on 2026-12-24. `.eslintrc.json` extends `next/core-web-vitals`. `npm run lint` runs the ESLint CLI (`next lint` is deprecated). `next build` now lints too and fails on lint errors; warnings do not fail it.

- **Verified:** No `.eslintrc*` or `eslint.config.*` file exists.
- **Effect:** `npm run lint` (Next.js 14) asks to make a configuration. **Not verified** at runtime.
- **Solution:** Add `.eslintrc.json` with `{ "extends": "next/core-web-vitals" }`.

## KI-12

**Password change fails in browser-storage mode**

- **Status:** Fixed on 2026-12-24. Browser-storage mode was removed, so the route always has a database ([ADR-032](../decisions/records/ADR-032-database-only.md)).
- **Old problem:** `POST /api/auth/password` uses `prisma` directly. With no database, the call failed with 500.

## KI-13

**Server does not check the paid amount**

- **Verified:** `POST /api/bookings/:id/payment` accepts any `amount > 0`. The deposit is calculated in the browser.
- **Effect:** The receipt can show a value that is different from the deposit or the total. The admin must compare the receipt image with the booking price.
- **Solution:** Calculate the expected amounts on the server and show the difference to the admin.

## KI-14

**Role changes do not apply to current sessions**

- **Verified:** The role is in the JWT. The JWT is valid for 7 days. `readSession` does not read the database.
- **Effect:** An admin who loses the `ADMIN` role keeps admin access until they log out or the JWT expires.
- **Solution:** Read the role from the database in sensitive checks, or add a session version column.

## KI-15

**Possible overbooking under parallel requests**

- **Verified:** `createBooking` reads `bookedSlots` and then writes a new value in a transaction with the default isolation level. No row lock.
- **Effect:** Two bookings at the same time can both pass the seat check. **Not verified** by a test.
- **Solution:** Use an atomic conditional update (`UPDATE ... SET bookedSlots = bookedSlots + n WHERE bookedSlots + n <= maxCapacity`) or `SELECT ... FOR UPDATE`.

## KI-16

**Batch status not updated when capacity changes**

- **Verified:** `updateDepartureBatch` does not call `batchStatus`.
- **Effect:** If an admin lowers `maxCapacity`, a full batch can still show `open`. The seat check in `createBooking` still works.

## KI-17

**Joiner limit differs between browser and server**

- **Status:** Fixed on 2026-12-18 by [ADR-028](../decisions/records/ADR-028-joiner-limit-from-trip-seats.md).
- **Old problem:** `BookingForm.tsx` limited joiners to 10. `POST /api/bookings` limited to 30.
- **Fix:** Both use the trip's "Seats per departure" (`Adventure.maxParticipants`). The browser also limits to the seats left on the departure.

## KI-18

**Review rules are weak and reviews are not shown**

- **Status:** Fixed on 2026-12-24 by [ADR-030](../decisions/records/ADR-030-private-review-feedback.md). Reviews are private feedback on `/admin/feedback`. The server requires the reviewer's own booking, a finished trip, and one review per booking. Needs migration `20261224230000_review_one_per_booking`.

- **Verified:** No check that the trip is complete. No limit of one review for each booking. No page shows reviews to other users.
- **Solution:** A developer must confirm the intended review feature.

## KI-19

**No rate limit on login and password reset**

- **Verified:** No rate limit code exists in the auth routes or the middleware.
- **Effect:** Password guessing and email flooding are possible.
- **Solution:** Add a rate limit at the host or in the routes.

## KI-20

**Demo accounts with plain-text passwords**

- **Status:** Fixed on 2026-12-24 ([ADR-032](../decisions/records/ADR-032-database-only.md)).
- **Old problem:** `defaultUsers` in `src/shared/localStore/index.ts` had demo accounts with plain-text passwords, and the login route accepted a stored value that did not start with `$2` as plain text. In browser-storage mode, anyone who read the source could log in as the demo admin.
- **Fix:** The demo accounts were deleted with `src/shared/localStore/`. `src/app/api/auth/login/route.ts` signs in only when the stored value is a bcrypt hash that matches.

## KI-21

**Migrations and many source files are not committed**

- **Verified (git status, 2026-12-18):** `prisma/migrations/`, `prisma/seed.mjs`, the new auth routes, `src/app/api/rpc/`, and other files are untracked. Many files are modified but not committed.
- **Effect:** A new clone does not have the database migrations or the RPC endpoint. The build of a clone fails or differs.
- **Solution:** Commit the work. Make sure that `.env` is not included.

## KI-22

**Media routes return raw error text**

- **Verified:** `POST /api/media/presign` and `DELETE /api/media` return `error.message` with status 500.
- **Effect:** Internal messages (for example from the AWS SDK) can show to the user.

## KI-23

**Multi-step writes without a transaction**

- **Verified:** `createPaymentReceipt`, `updatePaymentReceiptStatus`, `submitWaiver`, and `toggleSavedAdventure` do two or more writes with no transaction.
- **Effect:** If a later write fails, the data is partly changed. Example: receipt saved, but booking `paymentStatus` not changed.

## KI-24

**Some admin actions are not audited**

- **Verified:** No audit log for `deleteAnnouncement`, video create, update, and delete, `resolveSupportTicket`, `PUT /api/admin/users`, `PUT /api/bookings/:id`.
- **Partly fixed:** `updateDepartureBatch` writes `Updated departure`, and `updateSystemConfig` writes the settings entry on the server.

## KI-25

**Reviews are saved two times in database mode**

- **Status:** Fixed. The logbook form (`LogbookForm`) in `src/app/(member)/(shell)/my-bookings/page.tsx` calls only RPC `createReview`. The extra `POST /api/reviews` call, kept for browser-storage mode, was removed with that mode on 2026-12-24.
- **Old problem:** `handleSubmitLogbook` called `createReview` (RPC, saves a row), then `POST /api/reviews` with the result (saves a second row).
- **Verification:** Submit one review. `SELECT count(*) FROM "Review" WHERE "bookingId" = '<id>'` returns 1. Rows saved before the fix can still be duplicated; see [debugging guide](debugging-guide.md#data-consistency-checks).

## KI-26

**Reactivated cancelled booking does not take seats**

- **Status:** Fixed on 2026-12-24.
- **Old problem:** `updateBookingStatus` freed seats when a booking changed to `cancelled`, but did not take them back when it changed from `cancelled` to another status. Approving a receipt for a cancelled booking (`updatePaymentReceiptStatus`) set it to `confirmed` the same way. `bookedSlots` then fell below the real number of joiners, so more bookings than seats were possible.
- **Fix:** `retakeSeats` in `src/backend/data/prisma/bookings.ts` adds the joiners back with the same capacity check as a new booking. Both paths claim the change away from `cancelled` first, so the seats are taken once. If the departure is cancelled, gone, or has too few seats, the change is refused and nothing is saved (for a receipt approval, the receipt stays pending).
- **Files:** `src/backend/data/prisma/bookings.ts`, `src/backend/data/prisma/payments.ts`, `src/app/api/bookings/[id]/route.ts`, `src/app/admin/bookings/page.tsx`
- **Verification:** Not tested at runtime. Typecheck passes.
