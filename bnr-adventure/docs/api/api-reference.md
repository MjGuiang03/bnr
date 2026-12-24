# API reference (REST)

This document lists all REST endpoints in `src/app/api/`. Verified against the route files on 2026-12-18.

- Authentication endpoints: see [authentication-api.md](authentication-api.md).
- RPC endpoint (`POST /api/rpc`): see [rpc-reference.md](rpc-reference.md).
- Error format: see [error-responses.md](error-responses.md).

## Conventions

| Item | Rule |
|---|---|
| Base URL | Same origin as the site. No version prefix. |
| Format | JSON request and response bodies |
| Authentication | Cookie `bnr-token` (httpOnly JWT). The browser sends it automatically on same-origin requests. |
| User identity | Always from the cookie. The server ignores `userId` in the body. |
| Error body | `{ "error": "<message>" }` |
| Private data | `Cache-Control: no-store` on most responses |
| Route parameters | Next.js 14 style: `{ params: { id } }` |

## Endpoint summary

| Method | Path | Access | File |
|---|---|---|---|
| GET | `/api/bookings` | Staff (all) or self (`?userId=`) | `src/app/api/bookings/route.ts` |
| POST | `/api/bookings` | User | `src/app/api/bookings/route.ts` |
| GET | `/api/bookings/:id` | Owner or staff | `src/app/api/bookings/[id]/route.ts` |
| PUT | `/api/bookings/:id` | Owner (cancel only) or staff | `src/app/api/bookings/[id]/route.ts` |
| GET | `/api/bookings/:id/payment` | Owner or staff | `src/app/api/bookings/[id]/payment/route.ts` |
| POST | `/api/bookings/:id/payment` | Owner or staff | `src/app/api/bookings/[id]/payment/route.ts` |
| GET | `/api/bookings/:id/waiver` | Owner or staff | `src/app/api/bookings/[id]/waiver/route.ts` |
| POST | `/api/bookings/:id/waiver` | Owner or staff | `src/app/api/bookings/[id]/waiver/route.ts` |
| GET | `/api/reviews` | Public | `src/app/api/reviews/route.ts` |
| POST | `/api/reviews` | User | `src/app/api/reviews/route.ts` |
| POST | `/api/media/presign` | User (non-admin: `receipts` only) | `src/app/api/media/presign/route.ts` |
| GET | `/api/media/private?key=` | Staff, or the traveler who uploaded the receipt | `src/app/api/media/private/route.ts` |
| GET | `/api/media/receipt?id=` | Staff, or the traveler whose booking it is | `src/app/api/media/receipt/route.ts` |
| DELETE | `/api/media?key=` | Admin | `src/app/api/media/route.ts` |
| GET | `/api/admin/users` | Admin | `src/app/api/admin/users/route.ts` |
| POST | `/api/admin/users` | Admin | `src/app/api/admin/users/route.ts` |
| PUT | `/api/admin/users` | Admin | `src/app/api/admin/users/route.ts` |
| POST | `/api/rpc` | Per function | `src/app/api/rpc/route.ts` |
| * | `/api/auth/*` | See auth document | `src/app/api/auth/*/route.ts` |

> **NOTE:** Older REST routes for adventures, schedules, payments, settings, notifications, videos, announcements, support, check-in, and audit logs are deleted in the working tree. Their functions moved to `/api/rpc`. See the [changelog](../project-history/changelog.md).

---

## Bookings

### GET `/api/bookings`

Lists bookings.

| Item | Value |
|---|---|
| Access | User. No `userId`: staff only. `userId` of another user: staff only. |
| Query | `userId` (optional) |
| Response 200 | `Booking[]`, newest first |
| Errors | 401, 403 `Not allowed.`, 500 `We couldn’t load bookings. Try again.` |

Example:

```http
GET /api/bookings?userId=clx1abc...
Cookie: bnr-token=...
```

```json
[
  {
    "id": "clx9...",
    "userId": "clx1abc...",
    "adventureId": "mt-pulag",
    "adventureTitle": "Mt. Pulag Sea of Clouds",
    "participantNames": ["Juan Dela Cruz"],
    "participantCount": 1,
    "price": 4500,
    "date": "2027-01-15",
    "status": "pending",
    "paymentStatus": "unpaid",
    "batchId": "batch-1",
    "checkedIn": false,
    "waiverSigned": false,
    "createdAt": "2026-12-18T02:00:00.000Z",
    "updatedAt": "2026-12-18T02:00:00.000Z"
  }
]
```

### POST `/api/bookings`

Makes a booking for the logged-in user.

| Item | Value |
|---|---|
| Access | User |
| Body | `adventureId` (string, required), `participantNames` (string[], 1 to the trip's `maxParticipants`, required), `date` (string) or `batchId` (string), one is required |
| Ignored | `userId`, `adventureTitle`, `price`, `participantCount` |
| Response 201 | `Booking` |
| Errors | 400 validation, 401, 404 `This adventure is no longer available.`, 409 business rule message, 500 |

409 messages come from `createBooking`: `This adventure is no longer available.`, `That departure no longer exists.`, `That departure is closed.`, `Only N slots left on this departure.`, `This departure is sold out.`

### GET `/api/bookings/:id`

| Item | Value |
|---|---|
| Access | Owner or staff |
| Response 200 | `Booking` |
| Errors | 401, 403 `Not allowed.`, 404 `Booking not found.` |

### PUT `/api/bookings/:id`

Changes the booking status.

| Item | Value |
|---|---|
| Access | Staff: any status. Owner: `cancelled` only, and only if `paymentStatus` is not `verified`. |
| Body | `{ "status": "confirmed" \| "pending" \| "completed" \| "cancelled" }` |
| Response 200 | `{ "success": true }` |
| Errors | 400 `Unknown status.`, 401, 403 `Not allowed.`, 403 `Paid bookings are cancelled through support so we can arrange a refund or transfer.`, 404 |

Cancellation gives back the seats on the departure. This REST route does **not** write an audit log. The RPC `updateBookingStatus` does.

### GET `/api/bookings/:id/payment`

| Item | Value |
|---|---|
| Access | Owner or staff |
| Response 200 | `{ "receipts": PaymentReceipt[] }` |

### POST `/api/bookings/:id/payment`

Submits a payment receipt.

| Item | Value |
|---|---|
| Access | Owner or staff |
| Body | `amount` (number > 0), `paymentMethod` (`gcash`, `maya`, `bdo`, `bpi`, `bank_transfer`), `referenceNumber` (non-empty), `r2Key` (key from the presign response) or `receiptUrl` (JPEG, PNG or WebP data URL); `notes` (optional). With `r2Key`, the server sets `receiptUrl` itself. |
| Response 201 | `{ "message": "Payment receipt submitted", "receipt": PaymentReceipt }` |
| Errors | 400 `Enter the amount, payment method, and reference number.`, 400 `Upload a photo or screenshot of your receipt.`, 400 `That receipt upload is not valid. Upload the receipt again.`, 400 `That receipt image is not valid. Upload the receipt again.`, 409 `This booking is already paid.`, 500 |

Side effects: booking `paymentStatus = payment_submitted`, one notification for each admin.

### GET `/api/bookings/:id/waiver`

| Item | Value |
|---|---|
| Access | Owner or staff |
| Response 200 | `{ "waiver": BookingWaiver \| null }` |

### POST `/api/bookings/:id/waiver`

| Item | Value |
|---|---|
| Access | Owner or staff |
| Body | `participantName`, `emergencyContactName`, `emergencyContactPhone`, `relationship` (all required); `medicalConditions`, `allergies` (optional, saved as `None` if empty) |
| Response 201 | `{ "message": "Waiver saved", "waiver": BookingWaiver }` |
| Errors | 400 `Add the participant name, emergency contact name, phone, and relationship.`, 500 |

---

## Reviews

### GET `/api/reviews`

| Item | Value |
|---|---|
| Access | Public |
| Query | `adventureId` (optional) |
| Response 200 | `{ "reviews": Review[] }` |
| Headers | `Cache-Control: public, s-maxage=60, stale-while-revalidate=120` |

### POST `/api/reviews`

| Item | Value |
|---|---|
| Access | User |
| Body | `adventureId` (required), `rating` (required), `comment` (required), `bookingId`, `adventureTitle`, `summitDate` (optional) |
| Response 201 | `{ "review": Review }` |
| Errors | 400 `Add a rating and a short comment.`, 403 `Not allowed.` (booking of another user), 500 |

---

## Media

### POST `/api/media/presign`

Signs an R2 upload URL. See [media module](../modules/media-management.md).

| Item | Value |
|---|---|
| Access | User. Non-admins can use folder `receipts` only. |
| Body | `filename` (required), `contentType` (required), `size` (bytes, positive integer, required), `folder` (default `videos`) |
| Response 200 | `{ "uploadUrl", "publicUrl", "key" }`. Folder `receipts`: `{ "uploadUrl", "publicUrl": null, "key", "viewUrl" }`. |
| Errors | 400 missing fields or `Unsupported file type: <type>`, 401 `Log in to upload files.`, 403 `Not allowed.`, 413 size message, 503 R2 not set (folder `receipts`: private bucket not set), 500 |

Folder `receipts` uses the private bucket. The key is `receipts/<userId>/<timestamp>-<name>`. See [ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md).

### GET `/api/media/private?key=<key>`

Opens a payment receipt from the private bucket.

| Item | Value |
|---|---|
| Access | Staff: all receipts. Other users: keys under `receipts/<own id>/` only. |
| Query | `key` (required, must match `receipts/<id>/<name>`) |
| Response 302 | Redirect to a signed R2 link. The link expires after 60 seconds. |
| Headers | `Cache-Control: private, no-store` |
| Errors | 401 `Log in to view this file.`, 403 `Not allowed.`, 404 `File not found.`, 503 private bucket not set, 500 |

### GET `/api/media/receipt?id=<receiptId>`

Opens one payment receipt image. Every receipt that the API returns has `receiptUrl` set to this path, so lists never carry the image.

| Item | Value |
|---|---|
| Access | Staff: all receipts. Other users: receipts of their own bookings. |
| Query | `id` (required, receipt ID) |
| Response 302 | Private bucket: redirect to a signed R2 link that expires after 60 seconds (`Cache-Control: private, no-store`). Older public or `/api/media/private` links: redirect to that link. |
| Response 200 | Inline receipt: the image bytes, with its `Content-Type`, `Cache-Control: private, max-age=3600`, `X-Content-Type-Options: nosniff`. |
| Errors | 401 `Log in to view this file.`, 403 `Not allowed.`, 404 `File not found.`, 503 private bucket not set, 500 |

### DELETE `/api/media?key=<key>`

| Item | Value |
|---|---|
| Access | Admin |
| Query | `key` (required) |
| Response 200 | `{ "message": "Deleted object from R2", "key": "<key>" }` |
| Errors | 400 `key query param is required`, 403 `Administrator access required.`, 503, 500 |

---

## Admin users

### GET `/api/admin/users`

| Item | Value |
|---|---|
| Access | Admin |
| Response 200 | `User[]` without `password` |

### POST `/api/admin/users`

| Item | Value |
|---|---|
| Access | Admin |
| Body | `name`, `email`, `password` (8+ characters), `role` (`USER`, `COORDINATOR`, `ADMIN`; other values become `USER`) |
| Response 201 | `User` |
| Errors | 400, 409 `An account with this email already exists.`, 500 |
| Side effect | Audit log `Created account` |

### PUT `/api/admin/users`

| Item | Value |
|---|---|
| Access | Admin |
| Body | `{ "userId": "...", "role": "COORDINATOR" }` |
| Response 200 | `{ "success": true }` |
| Errors | 400 `Missing user or role.`, 403 `You cannot change your own role.`, 404 `User not found.` |

## Middleware

`src/proxy.ts` runs only for `/`, the `/admin/:path*` pages and the member pages. It does not run for `/api/*`. Each API route checks access itself.
