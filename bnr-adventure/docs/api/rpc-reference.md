# RPC reference (`POST /api/rpc`)

File: `src/app/api/rpc/route.ts`. Browser client: `src/frontend/data/rpc.ts`.

The RPC endpoint is one URL for most data functions. Pages and components call it through `src/frontend/data/client.ts`, which re-exports `src/frontend/data/rpc.ts`.

## Request

```http
POST /api/rpc
Content-Type: application/json
Cookie: bnr-token=...

{ "fn": "getBookingsByUser", "args": ["clx1abc..."] }
```

- `fn`: the function name. It must be a key of `handlers`. The server uses `hasOwnProperty`, so names like `constructor` are refused.
- `args`: an array of positional arguments. A value that is not an array becomes `[]`.

## Response

| Case | Status | Body |
|---|---|---|
| Success | 200 | `{ "result": <value or null> }`, `Cache-Control: no-store` |
| Unknown function | 404 | `{ "error": "Unknown action." }` |
| Not logged in | 401 | `{ "error": "Log in to continue." }` |
| Access denied | 403 | `{ "error": "Staff access required." }`, `"Administrator access required."`, `"Not allowed."`, `"Booking not found."`, or another `Denied` message |
| Business rule or other error | 400 | `{ "error": "<message>" }` |
| Prisma error | 400 | `{ "error": "Something went wrong. Try again." }` |

> **NOTE:** A `Denied` error returns 401 only if the message starts with `Log in`. All other `Denied` errors return 403, including `Booking not found.`

The browser client throws `RpcError(message, status)`. On 401 it clears the cached profile.

## Access helpers

| Helper | Rule |
|---|---|
| `needUser(s)` | Session must exist |
| `needStaff(s)` | Role `ADMIN` or `COORDINATOR` |
| `needAdmin(s)` | Role `ADMIN` |
| `selfOrStaff(s, userId)` | Session user is `userId`, or staff |
| `ownBooking(s, bookingId)` | Booking exists, and the session user owns it or is staff |
| `audit(...)` | Writes an audit log. Errors are ignored. |

## Functions

### Public (no session needed)

| Function | Arguments | Notes |
|---|---|---|
| `getAllAdventures` | `[activeOnly = true]` | Non-staff always get active only |
| `getAdventureById` | `[id]` | Inactive: `null` for non-staff |
| `getDepartureBatchesByAdventure` | `[adventureId]` | |
| `getAllDepartureBatches` | `[]` | |
| `getDepartureBatchById` | `[id]` | |
| `getAllVideos` | `[filters?]` | Non-staff: `activeOnly` forced to `true` |
| `getAllReviews` | `[adventureId?]` | |
| `getSystemConfig` | `[]` | Includes payment account details |
| `getSavedAdventureIds` | `[]` | `[]` with no session |

### User (own data)

| Function | Arguments | Access rule | Notes |
|---|---|---|---|
| `getBookingsByUser` | `[userId]` | Self or staff | |
| `getBookingById` | `[id]` | Owner or staff | |
| `getBookingView` | `[id]` | Owner or staff | The voucher and payment read: the booking, its trip (also when closed for booking; `drivers` only for staff), its departure and the emergency hotline. Returns `BookingView`. |
| `getBookingPrep` | `[id]` | Owner or staff | `getBookingView` plus the booking's waiver. Returns `BookingPrep`. |
| `getMyBookingsView` | `[]` | User | The session user's bookings and reviews, `{ id, imageUrl, location }` of each booked trip, and the seats of the departures of unpaid bookings. Returns `MyBookingsView`. |
| `updateBookingStatus` | `[id, status]` | Owner (cancel only, not when verified) or staff | Staff change: audit `Set booking <status>` |
| `createPaymentReceipt` | `[receipt]` | Owner of `receipt.bookingId` or staff | Checks `receiptUrl` and `r2Key` with `resolveReceiptUpload` (403 on a bad value). Sets `userId` to the booking owner. Other fields are not checked. [KI-07](../debugging/known-issues.md#ki-07) |
| `getPaymentReceiptsByBookingId` | `[bookingId]` | Owner or staff | |
| `getWaiverByBookingId` | `[bookingId]` | Owner or staff | |
| `submitWaiver` | `[waiver]` | Owner of `waiver.bookingId` or staff | Fields checked with `waiverSchema`. Sends the traveler the "Waiver signed" notification. |
| `getAllNotifications` | `[userId?]` | User | Own rows. Admin with no argument: all rows |
| `listNotifications` | `[{ type?, page? }]`; `type` is `all` or a notification type | User | One page (25) of the session user's notifications, newest first, with the count of each type and the unread count. Returns `NotificationList`. |
| `markNotificationAsRead` | `[id]` | User | Own rows only |
| `markAllNotificationsAsRead` | `[]` | User | Argument ignored. Uses the session user. |
| `getUnreadNotificationCount` | `[]` | User | Unread rows of the session user. Used by the bell icons. |
| `updateNotificationPrefs` | `[prefs]` | User | `{ emailNotifications?, bookingUpdates? }`, booleans. Session user only. |
| `createPushSubscription` | `[subscription]` | User | `{ endpoint, keys: { p256dh, auth } }`. Upsert by endpoint; max 10 devices per user. |
| `deletePushSubscription` | `[endpoint]` | User | Own devices only |
| `toggleSavedAdventure` | `[_, adventureId]` | User | First argument ignored |
| `createReview` | `[review]` | User | `userId`, `userName` from session. No booking owner check. |
| `updateUser` | `[userId, patch]` | Self or admin | |
| `getUserStats` | `[userId]` | Self or staff | |
| `getAllSupportTickets` | `[userId?]` | User | Non-staff: own tickets only |
| `createSupportTicket` | `[ticket]` | User | `userId`, `userName`, `userEmail` from session |
| `getAllAnnouncements` | `[]` | User | |

### Staff (`ADMIN` or `COORDINATOR`)

| Function | Arguments | Audit |
|---|---|---|
| `getAllBookings` | `[]` | |
| `getAllWaivers` | `[]` | |
| `getDepartureManifest` | `[batchId]` | The joiner list of one departure: its bookings that are not cancelled (newest first; old bookings without a departure count for every departure of their trip), with the lead's emergency contact and medical notes from the waiver. Returns `DepartureManifest`. |
| `toggleBookingCheckIn` | `[id, checkedIn]` | `Checked in joiner` / `Undid check-in` |
| `createAnnouncement` | `[title, content, targetRole, priority]` | `Published advisory` |
| `getAllUsers` | `[]` | |
| `getStaffOptions` | `[]` | Admins and coordinators (`id`, `name`, `role`), oldest account first, for the trip leader pickers. Returns `StaffOption[]`. |
| `getUserById` | `[id]` | (self or staff) |
| `resolveSupportTicket` | `[id]` | |

### Admin

| Function | Arguments | Audit |
|---|---|---|
| `updateUserRole` | `[id, role]` | `Changed user role`. Own role refused. |
| `createAdventure` | `[adventure]` | `Created adventure` |
| `updateAdventure` | `[id, patch]` | `Updated adventure` |
| `deleteAdventure` | `[id]` | `Deleted adventure` (soft delete, [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md)) |
| `deleteAnnouncement` | `[id]` | |
| `getAllPaymentReceipts` | `[]` | |
| `getPaymentReceiptById` | `[id]` | |
| `updatePaymentReceiptStatus` | `[id, status, reason?]` | `Verified payment` / `Rejected payment` |
| `createDepartureBatch` | `[batch]` | `Scheduled departure` |
| `updateDepartureBatch` | `[id, patch]` | |
| `deleteDepartureBatch` | `[id]` | `Deleted departure` |
| `getAllAuditLogs` | `[]` | |
| `updateSystemConfig` | `[patch]` | `Updated Platform Configuration` |
| `getDashboardSummary` | `[]` | Every number on `/admin`, worked out on the server. Returns `DashboardSummary`. |
| `getReportsSummary` | `[range]` (`30d`, `90d`, `year`, `all`) | The figures of `/admin/reports` for one period. Returns `ReportsSummary`. |
| `exportBookingsCsv` | `[range]` | CSV text of the bookings made in the period. |
| `listBookings` | `[{ tab, q?, page? }]`; `tab` is `review`, `unpaid`, `confirmed`, `cancelled`, `all` or `auto` | One page (25 rows) of `/admin/bookings`, with the tab counts and the verified revenue. `auto` opens `review` while receipts wait. Returns `BookingList`. |
| `getBookingDetail` | `[id]` | The booking dialog: booking, joiner contact, receipts (no images), paid amount, deposit percent. Returns `BookingDetail`. |
| `getAdventureAdminView` | `[id]` | `/admin/adventures/:id` in one read: the trip, its departures (earliest first) and its bookings that are not cancelled, each with the booker's name, email, phone and emergency contact. Returns `AdventureAdminView`. |
| `getAdventureOptions` | `[]` | Admin. The trip picker of `/admin/videos`: `{ id, title }` of every trip that is not deleted, closed ones too, oldest first. |
| `listUsers` | `[{ role?, q?, page? }]`; `role` is `All`, `ADMIN`, `COORDINATOR` or `USER` | One page (25) of `/admin/users`, oldest account first, with the count of each role. `q` matches the name or email. No passwords. Returns `UserList`. |
| `listAuditLogs` | `[{ category?, q?, page? }]`; `category` is `all` or an audit category | One page (25) of the audit log, newest first. `q` matches the actor, action, details or target ID. Every entry can be reached. Returns `AuditLogList`. |
| `exportAuditLogsCsv` | `[{ category?, q? }]` | CSV text of the matching entries, newest first, at most 10,000 rows. |
| `createVideo` | `[video]` | Returns the saved video with `adventureTitle`, like `getAllVideos` |
| `updateVideo` | `[id, patch]` | Returns the saved video with `adventureTitle`, like `getAllVideos` |
| `deleteVideo` | `[id]` | |

## Functions that are not in RPC

`createBooking` is REST only (`POST /api/bookings`). `createUser` is REST only (`POST /api/auth/register`, `POST /api/admin/users`). `getUserForLogin` is server only.

## Procedure: add an RPC function

1. Add the function to the matching `src/backend/data/prisma/<domain>.ts`. `src/backend/data/prisma/index.ts` and `src/backend/data/index.ts` re-export it.
2. Add a browser wrapper in `src/frontend/data/rpc.ts`: `export const myFn = (...) => rpc<T>('myFn', ...)`.
3. Add a handler in `handlers` in `src/app/api/rpc/route.ts`.
4. In the handler, call an access helper first.
5. Take the user ID from the session, not from `args`.
6. Add the function to this document.

> **WARNING:** A handler with no access helper is public. Any visitor can call it.
