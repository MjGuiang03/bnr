# Administration module

## 1. Overview

The administration module is the set of `/admin/*` pages. Only `ADMIN` users can open them (`src/proxy.ts`). The pages use the same data functions as the rest of the application, mostly through RPC.

## 2. Responsibilities

- Dashboard with counts, revenue, and items that need action.
- Reports for a period.
- Management of adventures, departures, bookings, payments, joiners, videos, users, and announcements. Each has its own module document.
- Audit log list.
- Platform settings.

## 3. Admin menu

Source: `adminNavSections` in `src/app/admin/layout.tsx`.

| Section | Item | URL | Module document |
|---|---|---|---|
| Overview | Dashboard | `/admin` | This document |
| Overview | Reports | `/admin/reports` | This document |
| Operations & Trails | Adventures | `/admin/adventures` | [Adventures](adventure-management.md), [Departures](departure-schedules.md) |
| Operations & Trails | Bookings & payments | `/admin/bookings` | [Bookings](booking-management.md), [Payments](payment-management.md) |
| Operations & Trails | Joiner list | `/admin/coordinators` | [Trip preparation](trip-preparation.md) |
| Operations & Trails | Videos | `/admin/videos` | [Media](media-management.md) |
| Finance & Community | Users and roles | `/admin/users` | [User management](user-management.md) |
| Finance & Community | Announcements | `/admin/announcements` | [Notifications](notification-management.md) |
| System & Security | Audit logs | `/admin/audit-logs` | This document |
| System & Security | Platform settings | `/admin/settings` | This document |

## 4. Source files

| File | Content |
|---|---|
| `src/app/admin/layout.tsx` | Layout, menu, top bar. Renders at once from the cached profile; `useSession` confirms it with `GET /api/auth/me`. |
| `src/app/admin/page.tsx` | Dashboard |
| `src/app/admin/reports/page.tsx` | Reports |
| `src/app/admin/audit-logs/page.tsx` | Audit logs |
| `src/app/admin/settings/page.tsx` | Platform settings |
| `src/frontend/components/admin/AdminTodo.tsx` | Optional "Needs attention" list |
| `src/frontend/components/admin/ColumnChart.tsx` | Revenue bar chart |
| `src/frontend/components/admin/LoadError.tsx`, `OfflineBanner.tsx` | Error and offline states |
| `src/shared/lib/revenue.ts` | Revenue calculations |
| `src/frontend/lib/friendlyError.ts` | Safe error messages |

## 5. Dashboard (`/admin`)

- One request: `getDashboardSummary` works out every number on the server (`src/backend/data/prisma/reports.ts`) and returns only what the page shows (a few kilobytes). Before, the page loaded six whole tables.
- Shows paid revenue, month-to-date revenue against the same days of last month (`monthToDate`), and a booking status split.
- "Needs attention" items: payment slips to verify, bookings awaiting payment, departures in the next 7 days, joiners without a signed waiver.
- Seat bars for the next departures. Amber marks a departure in the next 7 days that is less than half full (code comment).
- Lets the admin change a booking status (`pending`, `confirmed`, `cancelled`). After a change, the page asks for the summary again.

`AdminTodo` is a second, optional list. It shows only when `NEXT_PUBLIC_ENABLE_ADMIN_TODO=true`.

## 6. Reports (`/admin/reports`)

- Period filter by the date when the booking was made. `getReportsSummary(range)` works out the figures on the server. While another period loads, the last figures stay on screen, dimmed.
- Export CSV calls `exportBookingsCsv(range)`, so the file is made only when the admin asks for it. A text field that starts with `=`, `+`, `-` or `@` gets a leading `'`, so spreadsheet apps do not run it as a formula.
- Monthly revenue for 6 or 12 months, up to this month. The current month has a hatched bar, because it is not complete (code comment).
- Figures by route (adventure), by category, and by coordinator (from assigned departures).

## 7. Revenue rules (`src/shared/lib/revenue.ts`)

| Function | Rule |
|---|---|
| `isPaid(b)` | `status` is `confirmed` or `completed` |
| `bookingTotal(b)` | `b.price` if it is a number above 0, else `null` (unpriced) |
| `sumRevenue(list)` | Sum of priced bookings, and the count of unpriced bookings |
| `madeAt(b)` | `createdAt`, or `date` if `createdAt` is missing |
| `monthlyRevenue(bookings, n)` | Paid revenue for each of the last `n` months |
| `monthToDate(bookings)` | This month from day 1 to today, against the same days of last month |

Months and days are calendar days in the Philippines (`phParts` in `src/shared/lib/tripDate.ts`), whatever the time zone of the server or the admin's device.

> **CAUTION:** `booking.price` is already the total for all joiners. Do not multiply it by the joiner count. Code comment in `src/shared/lib/revenue.ts`.

Revenue is the booking total of paid bookings. It is not the sum of verified receipts. A booking with only a verified deposit counts as its full total.

## 8. Audit logs (`/admin/audit-logs`)

`listAuditLogs({ category, q, page })` returns 25 entries a page, newest first, so every entry can be reached (the old list stopped at the newest 500). The category filter and the search (actor, action, details, target ID) run on the server. Export CSV calls `exportAuditLogsCsv({ category, q })`: the matching entries, newest first, at most 10,000 rows. A text field that starts with `=`, `+`, `-` or `@` gets a leading `'`. Access: admin.

Events that write an audit log:

| Action text | Category | Written by |
|---|---|---|
| `Created account` | `user` | `POST /api/admin/users` |
| `Changed user role` | `user` | RPC `updateUserRole` |
| `Created adventure`, `Updated adventure`, `Deleted adventure` | `adventure` | RPC |
| `Published advisory` | `adventure` | RPC `createAnnouncement` |
| `Set booking <status>` | `booking` | RPC `updateBookingStatus` (staff only) |
| `Checked in joiner`, `Undid check-in` | `booking` | RPC `toggleBookingCheckIn` |
| `Verified payment`, `Rejected payment` | `payment` | RPC `updatePaymentReceiptStatus` |
| `Scheduled departure`, `Deleted departure` | `schedule` | RPC |
| `Updated departure` | `schedule` | RPC `updateDepartureBatch` |
| `Updated Platform Configuration` | `settings` | RPC `updateSystemConfig` |

Not audited: `deleteAnnouncement`, video changes, `resolveSupportTicket`, `PUT /api/admin/users`, `PUT /api/bookings/:id`. [KI-24](../debugging/known-issues.md#ki-24)

RPC audit writes use `.catch(() => {})`. A failed audit write does not stop the action.

## 9. Platform settings (`/admin/settings`)

Fields: see table `SystemConfig` in [database schema](../database/database-schema.md#table-systemconfig).

- Organization name, tagline, support email, emergency hotline.
- GCash, Maya, BDO, BPI account names and numbers.
- QR images (upload to R2 folder `qr`, or a data URL if R2 is not set).
- Deposit percentage.
- Cancellation policy text.

`getSystemConfig` is public, because the payment and support pages need it. `updateSystemConfig` is admin only.

The page reads `getSystemConfig` each time it opens and starts the form only from that read, not from the browser cache. A cached copy can be older than another admin's save, and saving it would undo their change. After a save, the page puts the returned settings in the cache.

## 10. Error handling

- Admin pages use `friendlyError(err, fallback)`. It shows an offline message, a session message for 401 and 403, a conflict message for 409, or the fallback.
- `LoadError` shows a retry button.
- `OfflineBanner` shows when `navigator.onLine` is `false`.

## 11. Dependencies

All other modules.

## 12. Known limitations

- Coordinators cannot open any admin page. [KI-04](../debugging/known-issues.md#ki-04)
- No support ticket page. [KI-03](../debugging/known-issues.md#ki-03)
- Reports load all bookings into the browser. Performance with many bookings is **not verified**.
- Some admin actions are not audited. [KI-24](../debugging/known-issues.md#ki-24)
