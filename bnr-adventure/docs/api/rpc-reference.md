# RPC reference (`POST /api/rpc`)

File: `src/app/api/rpc/route.ts`. Browser client: `src/frontend/data/rpc.ts`.

The RPC endpoint is one URL for most data functions. The browser uses it in database mode only. In browser-storage mode, `src/frontend/data/client.ts` calls `src/shared/localStore/index.ts` directly and no RPC call happens.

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
| `updateBookingStatus` | `[id, status]` | Owner (cancel only, not when verified) or staff | Staff change: audit `Set booking <status>` |
| `createPaymentReceipt` | `[receipt]` | Owner of `receipt.bookingId` or staff | Checks `receiptUrl` and `r2Key` with `resolveReceiptUpload` (403 on a bad value). Sets `userId` to the booking owner. Other fields are not checked. [KI-07](../debugging/known-issues.md#ki-07) |
| `getPaymentReceiptsByBookingId` | `[bookingId]` | Owner or staff | |
| `getWaiverByBookingId` | `[bookingId]` | Owner or staff | |
| `submitWaiver` | `[waiver]` | Owner of `waiver.bookingId` or staff | No field validation |
| `getAllNotifications` | `[userId?]` | User | Own rows. Admin with no argument: all rows |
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
| `toggleBookingCheckIn` | `[id, checkedIn]` | `Checked in joiner` / `Undid check-in` |
| `createAnnouncement` | `[title, content, targetRole, priority]` | `Published advisory` |
| `getAllUsers` | `[]` | |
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
| `createAuditLog` | `[log]` | Actor fields from session |
| `updateSystemConfig` | `[patch]` | |
| `createVideo` | `[video]` | |
| `updateVideo` | `[id, patch]` | |
| `deleteVideo` | `[id]` | |

## Functions that are not in RPC

`createBooking` is REST only (`POST /api/bookings`). `createUser` is REST only (`POST /api/auth/register`, `POST /api/admin/users`). `getUserForLogin` is server only.

## Procedure: add an RPC function

1. Add the function to `src/backend/data/prisma/` and `src/shared/localStore/index.ts`.
2. Add the name to the export lists in `src/backend/data/index.ts` and `src/frontend/data/client.ts`.
3. Add a browser wrapper in `src/frontend/data/rpc.ts`: `export const myFn = (...) => rpc<T>('myFn', ...)`.
4. Add a handler in `handlers` in `src/app/api/rpc/route.ts`.
5. In the handler, call an access helper first.
6. Take the user ID from the session, not from `args`.
7. Add the function to this document.

> **WARNING:** A handler with no access helper is public. Any visitor can call it.
