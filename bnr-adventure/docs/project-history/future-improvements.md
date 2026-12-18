# Future improvements

This document separates **identified problems** (found in the code) from **recommendations** (ideas). Nothing here is implemented. Do not treat a recommendation as a decision. Write an ADR before you implement a major item.

## A. Identified problems

Each problem has an entry in [known issues](../debugging/known-issues.md).

| Priority | Problem | KI |
|---|---|---|
| 1 | Commit the working tree, including migrations | KI-21 |
| 1 | Reviews saved two times in database mode | KI-25 |
| 1 | Reactivated cancelled booking does not take seats | KI-26 |
| 2 | Possible overbooking under parallel requests | KI-15 |
| 2 | RPC skips REST validation | KI-07 |
| 2 | Server does not check paid amount | KI-13 |
| 2 | Role change does not end sessions | KI-14 |
| 2 | No rate limit on auth | KI-19 |
| 2 | Coordinator role has no UI | KI-04 |
| 2 | No admin support ticket page | KI-03 |
| 3 | Broadcast notification read state | KI-02 |
| 3 | Receipt data URL fallback | KI-08 |
| 3 | Multi-step writes without transactions | KI-23 |
| 3 | Missing audit logs | KI-24 |
| 3 | Old config in `next.config.js` | KI-06 |
| 3 | Unused packages and code | KI-09 |
| 3 | Out-of-date README | KI-10 |
| 3 | No ESLint config | KI-11 |
| 3 | Batch status on capacity change | KI-16 |

## B. Technical debt

| Item | Description |
|---|---|
| Two data implementations | Every data function exists in `src/shared/localStore/` and `src/backend/data/prisma/`. They differ. Recommendation (2026-12-18): remove browser-storage mode and use database mode only. Waiting for the developer (ADR-002). |
| REST and RPC overlap | Bookings, payments, waivers, and reviews have both paths with different rules. |
| Validation by hand | Each route validates in its own way. No shared schema. |
| `any` types | Many `any` casts in the data facades and pages. |
| Large page files | `admin/adventures/page.tsx` (1018 lines), `bookings/[id]/payment/page.tsx` (641 lines), `admin/bookings/page.tsx` (634 lines). |
| No tests | See [testing guide](../testing/testing-guide.md). |

## C. Recommendations: security

- Move all input validation into `src/backend/data/prisma/`, or use a schema library in one place. (`zod` is already declared.)
- Read the role from the database for admin actions, or add a session version.
- Add rate limits for login, register, forgot-password, and send-verification.
- Remove the plain-text password branch from the login route in database mode.
- Limit `images.remotePatterns` to known hosts.
- Move old receipts from the public bucket to the private bucket (ADR-026 covers new receipts only).
- Return only general messages from the media routes.

## D. Recommendations: data integrity

- Add a restore button for soft-deleted adventures (ADR-024).
- Atomic seat update with a condition, or a row lock.
- Put multi-step writes in transactions.
- Add database `CHECK` constraints or enums for status values.
- Add foreign keys for `coordinatorId` and `Review.bookingId`, if the business agrees.
- A unique key on `Review(bookingId)` if one review for each booking is the rule.

## E. Recommendations: performance

- Reports and the dashboard load all bookings into the browser. Add server-side summary queries when the data grows.
- Add indexes for frequent filters: `DepartureBatch.adventureId`, `PaymentReceipt.bookingId`, `PaymentReceipt.status`, `Review.adventureId`. Measure first.
- Use the in-memory cache (`src/shared/lib/cache.ts`) or HTTP caching for public reads in database mode. It is used only in browser-storage mode now.

## F. Recommendations: features

These are ideas. The business owner must confirm them.

- Coordinator workspace (joiner list and check-in for own departures).
- Admin support ticket page with resolve.
- Booking and payment emails.
- Trip reminders before departure.
- Automatic release of unpaid bookings after a time limit.
- Balance tracking after a deposit.
- Per-joiner waivers and check-in.
- Show reviews on adventure pages.
- Itinerary (day plan) for each adventure.
- Destination data and maps (the `coordinates` type exists).
- Notify travelers when a departure is cancelled.

## G. Recommendations: maintenance

- Add `.eslintrc.json` and a `test` script.
- Add a CI pipeline: type check, build, tests.
- Add error tracking in production.
- Remove unused packages and the root `types/` folder.
- Replace the README with a link to `docs/README.md`.
- Pin the Node.js version (`engines` in `package.json` or `.nvmrc`).
