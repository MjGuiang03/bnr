# System workflows

Each workflow gives the start point and the user action. It then gives the frontend steps, the backend steps, and the database operations. It ends with the validation, the result, and the possible errors. All workflows are for database mode, unless the workflow says a different mode.

## W1. Registration

| Step | Description |
|---|---|
| Start | The sign-up panel (`AuthModal`) on the landing page. `/register` opens it. |
| User action | Types name, email, password, and optional phone and emergency contact. Clicks the submit button. |
| Frontend | `fetch('/api/auth/register')`. On success, caches the profile in `localStorage` and goes to the next page. |
| Backend | `src/app/api/auth/register/route.ts`: validates, checks email, calls `createUser`, sets the cookie. Sends a verification email if email auth is on. |
| Database | `SELECT User` by email. `INSERT User`. Optional: `UPDATE AuthToken`, `INSERT AuthToken`. |
| Validation | Required fields, email format, 8+ character password, unique email |
| Result | The user is logged in with role `USER`. |
| Errors | 400, 409, 500. See [authentication API](../api/authentication-api.md). |

## W2. Login and session check

```mermaid
flowchart TD
  A[User opens the login panel<br/>/?auth=login or /login] --> B[Types email and password]
  B --> C[POST /api/auth/login]
  C --> D{Valid?}
  D -- No --> E[401 Email or password is incorrect.]
  D -- Yes --> F[Set-Cookie bnr-token<br/>return user]
  F --> G[Browser caches profile]
  G --> H{role = ADMIN?}
  H -- Yes --> I[/admin]
  H -- No --> J[/home or next URL]
  J --> K[Member shell layout: useMemberGuard]
  K --> L[GET /api/auth/me<br/>shared, at most once a minute]
  L --> M{200?}
  M -- Yes --> N[Show page]
  M -- No --> O[Clear cache, remove a dead cookie<br/>redirect /?auth=login&next=...]
```

## W3. Adventure creation and publication

| Step | Description |
|---|---|
| Start | `/admin/adventures`, "create" modal |
| User action | Admin fills `TripForm`, uploads photos and video, adds dates, and saves. |
| Frontend | Uploads media to R2 (`AdventureMediaFields`). Calls RPC `createAdventure`. Then calls RPC `createDepartureBatch` for each date. |
| Backend | RPC checks `needAdmin`. `createAdventure` filters fields. Writes audit logs. |
| Database | `INSERT Adventure`. `INSERT DepartureBatch` for each date. `INSERT AuditLog` for each action. |
| Validation | Browser form only. Server filters field names. |
| Result | The adventure is visible to travelers if `active = true` (default). |
| Errors | 403 if not admin. Media upload errors (413, 503). |

To hide an adventure for a time, set `active = false` in the edit page. Delete is a soft delete: the trip leaves all lists, and its bookings and payments stay. See [ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md).

## W4. Booking

```mermaid
sequenceDiagram
  actor T as Traveler
  participant P as /adventures/:id (BookingForm)
  participant API as POST /api/bookings
  participant D as createBooking (transaction)
  participant DB as PostgreSQL

  T->>P: Open "Book now" (?book=1)
  P->>P: Show the batches from the page, ask again (RPC getDepartureBatchesByAdventure)
  T->>P: Select departure, joiners, names
  P->>API: {adventureId, participantNames, date, batchId}
  API->>API: requireUser, validate (1–30 names)
  API->>D: createBooking(session.id, ...)
  D->>DB: SELECT Adventure, SELECT DepartureBatch
  D->>D: Check active, closed, seats left (no seats taken)
  D->>DB: INSERT Booking (pending, unpaid, price = unit x count)
  D-->>API: Booking
  API-->>P: 201 Booking
  P->>T: Go to /bookings/:id/payment
```

| Item | Value |
|---|---|
| Validation | See [booking management](../modules/booking-management.md#8-validation-rules) |
| Result | Booking `pending`, `unpaid`. No seats taken: they are taken when the receipt is sent ([ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md)). |
| Errors | 400, 401, 404, 409 (sold out, closed, no longer available), 500 |

## W5. Payment submission

| Step | Description |
|---|---|
| Start | `/bookings/:id/payment` |
| User action | Selects a method and deposit or full. Pays outside the platform. Types the reference number. Uploads a screenshot. Submits. |
| Frontend | Resizes the image (max 1600 px, JPEG). `POST /api/media/presign` with folder `receipts`. `PUT` to the private R2 bucket. Fallback: data URL. Then `POST /api/bookings/:id/payment` with `r2Key`. |
| Backend | `requireOwnBooking`. Validates. Refuses if already verified. `createPaymentReceipt`. |
| Database | One transaction: lock the booking, `INSERT PaymentReceipt`, `UPDATE DepartureBatch` (take the seats if the booking holds none yet), `UPDATE Booking SET paymentStatus = 'payment_submitted'`. Then `INSERT Notification` for each admin. |
| Result | Page shows a success state. The voucher and `/my-bookings` show "Payment under review" at once (cached booking reads updated). The booking holds its seats. |
| Errors | 400, 401, 403, 409, 413, 500 |

## W6. Payment verification (admin)

```mermaid
flowchart TD
  A[Admin gets notification<br/>Payment receipt to review] --> B[/admin/bookings?tab=review]
  B --> C[Admin opens receipt image<br/>and compares with the bank or e-wallet record]
  C --> D{Payment found?}
  D -- Yes --> E[RPC updatePaymentReceiptStatus id, verified]
  E --> F[Receipt verified, verifiedAt set]
  F --> G[Booking confirmed, paymentStatus verified]
  G --> H[Notify traveler:<br/>Payment verified, slot confirmed]
  D -- No --> I[Admin types a reason]
  I --> J[RPC updatePaymentReceiptStatus id, rejected, reason]
  J --> K[Booking paymentStatus rejected<br/>seats given back]
  K --> L[Notify traveler:<br/>Payment needs another look<br/>link to payment page]
  L --> M[Traveler uploads a new receipt: W5]
  E --> N[Audit log Verified payment]
  J --> O[Audit log Rejected payment]
```

The comparison with the bank or e-wallet record happens outside the application.

## W7. Cancellation

| Step | Description |
|---|---|
| Start | `/admin/bookings` or `/admin` dashboard (staff). The traveler UI has no cancel button. |
| User action | Staff selects "cancel". A confirm dialog shows. |
| Frontend | RPC `updateBookingStatus(id, 'cancelled')` |
| Backend | `ownBooking`. Owner rules. `updateBookingStatus` transaction. Audit log for staff. |
| Database | Lock the booking. If it held seats: `UPDATE DepartureBatch` (seats back, status again). `UPDATE Booking SET status = 'cancelled'`. |
| Result | Booking cancelled. Seats free. |
| Errors | 403 for an owner when the booking is verified |

Refunds and transfers happen outside the application (code message: "through support").

## W8. Waiver and check-in

1. The traveler opens `/bookings/:id/prep` and selects the waiver tab.
2. The traveler types the participant name, emergency contact, phone, relationship, and optional medical data.
3. The page calls RPC `submitWaiver`. The signed waiver shows at once on the prep page, the voucher and `/my-bookings`.
4. The server upserts `BookingWaiver`, sets `Booking.waiverSigned = true`, and sends the traveler the "Waiver signed" notification.
5. On the trip day, the admin opens `/admin/coordinators` ("Joiner list").
6. The admin selects a departure. The page loads its joiner list (RPC `getDepartureManifest`) and shows each joiner, the waiver state, and the check-in state.
7. The admin clicks check-in. The button changes at once, and the page calls RPC `toggleBookingCheckIn`. If the call fails, the button goes back and the page shows a message.
8. The server sets `Booking.checkedIn` and writes an audit log.

## W9. Announcement

1. The admin opens `/admin/announcements`.
2. The admin types a title and content, and selects a target and a priority.
3. The page calls RPC `createAnnouncement`, then adds the saved announcement to the top of its list.
4. The server saves the announcement with `endDate` = now + 7 days.
5. If the target is `all` or `users`, the server makes one notification with `userId = 'all'`.
6. The server writes the audit log `Published advisory`.

## W10. Password reset (email auth on)

```mermaid
sequenceDiagram
  actor U as User
  participant F as /forgot-password
  participant A as POST /api/auth/forgot-password
  participant E as Email (Resend)
  participant R as /reset-password
  participant B as POST /api/auth/reset-password

  U->>F: Types email
  F->>A: {email}
  A->>A: Find user (case insensitive)
  A->>E: Link with raw token (1 hour)
  A-->>F: Same message for all emails
  U->>R: Opens link ?token=...
  R->>B: {token, newPassword}
  B->>B: consumeToken (one time)
  B->>B: Hash password, set emailVerified
  B-->>R: {ok: true}
```

## W11. Media upload (admin)

See [media module](../modules/media-management.md#upload-flow).

## W12. Platform settings change

1. The admin opens `/admin/settings`.
2. The admin changes fields or uploads QR images (R2 folder `qr`, or data URL).
3. The page calls RPC `updateSystemConfig`.
4. The server writes the audit log `Updated Platform Configuration` (category `settings`) and clears the cached settings (tag `config`).
5. The payment page and the support page read the new values through `getSystemConfig`.
