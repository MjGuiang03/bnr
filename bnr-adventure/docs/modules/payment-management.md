# Payment management module

## 1. Overview

Payment is manual. The traveler pays outside the platform with GCash, Maya, BDO, or BPI. Then the traveler uploads a receipt image. The reference number is optional; the page reads it from the image with OCR (Tesseract, in the browser, files served from `public/tesseract`) and fills the field when it is empty. An admin examines the receipt and verifies or rejects it.

Source of the manual process: `PRODUCT.md` ("Payment is via GCash or bank transfer, with proof uploaded and verified manually by admins").

## 2. Responsibilities

- Show the payment accounts and QR images from the platform settings.
- Calculate the deposit or the full amount.
- Upload the receipt image.
- Save the receipt and set the booking `paymentStatus`.
- Tell admins that a receipt is waiting.
- Let admins verify or reject the receipt, and tell the traveler.

## 3. Source files

| File | Content |
|---|---|
| `src/app/(member)/bookings/[id]/payment/page.tsx` | Payment page: method, deposit or full, accounts, QR, upload, submit |
| `src/app/admin/bookings/page.tsx` | "Bookings & payments" page. Tab `review` lists receipts to examine, oldest first. Receipt images load only in the booking dialog. |
| `next.config.js` (`redirects()`) | Old URL `/admin/payments` redirects to `/admin/bookings?tab=review` (307). |
| `src/app/admin/settings/page.tsx` | Account names, numbers, QR images, deposit percent |
| `src/app/api/bookings/[id]/payment/route.ts` | `GET`, `POST` |
| `src/backend/data/prisma/` | `createPaymentReceipt`, `updatePaymentReceiptStatus`, `getAllPaymentReceipts`, `getPaymentReceiptsByBookingId`, `getPaymentReceiptById` |
| `src/frontend/components/admin/AdminTodo.tsx` | Optional "Needs attention" list with receipts to review |

## 4. Important functions

| Function | Behavior |
|---|---|
| `createPaymentReceipt(data)` | One transaction: saves the receipt with status `submitted`, takes the booking's seats if it holds none yet, sets booking `paymentStatus = payment_submitted`. Refuses (409) if the departure has no room left ([ADR-029](../decisions/records/ADR-029-seats-taken-at-payment.md)). Takes `userId` and `adventureTitle` from the booking. Makes one notification for each admin. |
| `updatePaymentReceiptStatus(id, status, reason?)` | `verified`: sets `verifiedAt`, booking `status = confirmed`, `paymentStatus = verified` (takes the seats if the booking holds none), notifies the traveler. `rejected`: saves the reason, booking `paymentStatus = rejected` and seats given back (or `payment_submitted` if another receipt still waits; a verified booking stays verified), notifies the traveler. |
| `shrinkImage(file)` (payment page) | Makes the image a JPEG with a maximum side of 1600 px and quality 0.85. |

## 5. Database dependencies

`PaymentReceipt`, `Booking`, `Notification`, `User` (admins), `SystemConfig`.

## 6. API endpoints

| Method | Path or RPC | Access |
|---|---|---|
| GET | `/api/bookings/:id/payment` | Owner or staff |
| POST | `/api/bookings/:id/payment` | Owner or staff |
| POST | `/api/media/presign` with `folder: 'receipts'` | User |
| GET | `/api/media/private?key=<key>` | Staff, or the traveler who uploaded the receipt |
| GET | `/api/media/receipt?id=<receiptId>` | Staff, or the traveler whose booking it is. Every receipt's `receiptUrl` points here. |
| RPC | `createPaymentReceipt`, `getPaymentReceiptsByBookingId` | Owner or staff |
| RPC | `getAllPaymentReceipts`, `getPaymentReceiptById`, `listBookings`, `getBookingDetail` | Admin |
| RPC | `updatePaymentReceiptStatus` | Admin. Audit log `Verified payment` or `Rejected payment`. |
| RPC | `getSystemConfig` | Public |

## 7. Inputs and outputs

`POST /api/bookings/:id/payment` body:

```json
{
  "amount": 4500,
  "paymentMethod": "gcash",
  "referenceNumber": "1234567890",
  "receiptUrl": "https://pub-xxxx.r2.dev/receipts/1700000000000-receipt-abc.jpg",
  "notes": ""
}
```

Response `201`: `{ "message": "Payment receipt submitted", "receipt": { ... } }`.

## 8. Validation rules

| Rule | Where | Error |
|---|---|---|
| `amount > 0` | Server (REST) | 400 `Enter the amount, payment method, and reference number.` |
| `paymentMethod` is `gcash`, `maya`, `bdo`, `bpi`, or `bank_transfer` | Server (REST) | Same |
| `referenceNumber` blank, or 6 to 20 digits | Server (REST) and browser | `Use 6 to 20 digits for the reference number, or leave it blank.` |
| `receiptUrl` not empty | Server (REST) and browser | 400 `Upload a photo or screenshot of your receipt.` |
| Booking not already verified | Server (REST) | 409 `This booking is already paid.` |
| File is JPG, PNG or WebP, not empty, 15 MB or less (before resize), at least 200 px on each side | Browser | Message under the receipt field |
| Upload 10 MB or less, allowed image type | Server (presign) | 413 or 400 |

The server does **not** check that `amount` matches the deposit or the total. [KI-13](../debugging/known-issues.md#ki-13)

## 9. Business logic

### Amount

- Total: `booking.price`. If it is missing, the page uses 2500.
- Deposit: `round(total × depositPercentage / 100)`. Default `depositPercentage` is 50.
- The traveler selects "deposit" or "full".

### Payment methods

The page shows only accounts that are turned on in `enabledPaymentMethods` (Admin → Settings → Payment methods offered; default GCash only) and have a number in the settings. QR images come from `gcashQrUrl`, `mayaQrUrl`, `bdoQrUrl`, `bpiQrUrl`.

### Receipt storage

Receipts are private ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)).

1. The page asks `/api/media/presign` for an upload URL in folder `receipts`. The server signs an upload to the private bucket with key `receipts/<userId>/<timestamp>-<name>`.
2. The page uploads the JPEG to R2 with `PUT`. It shows the preview from `viewUrl` (`/api/media/private?key=...`).
3. On submit, the page sends `r2Key`. The server checks the key prefix and sets `receiptUrl` to the view path.
4. If the private bucket is not set, or the upload fails, the page keeps the image as a `data:` URL. Code comment: "otherwise keep the image inline so payment still works." [KI-08](../debugging/known-issues.md#ki-08)
5. `resolveReceiptUpload` refuses any other `receiptUrl`, for example an `https` link. The REST route and the RPC function both use it.

Receipts submitted before 2026-12-18 can have public bucket URLs. They stay as they are.

### Payment status

```mermaid
stateDiagram-v2
  [*] --> unpaid: booking made
  unpaid --> payment_submitted: receipt uploaded
  rejected --> payment_submitted: new receipt uploaded
  payment_submitted --> verified: admin verifies
  payment_submitted --> rejected: admin rejects
  verified --> [*]
```

When the status becomes `verified`, the booking `status` becomes `confirmed`.

A traveler can submit more than one receipt. Each receipt is a new row.

### Notifications

| Event | Receiver | Title | Link |
|---|---|---|---|
| Receipt submitted | Each `ADMIN` | `Payment receipt to review` | `/admin/bookings?tab=review` |
| Verified | Traveler | `Payment verified, slot confirmed` | `/bookings/:id` |
| Rejected | Traveler | `Payment needs another look` | `/bookings/:id/payment` |

## 10. Error handling

- REST returns 500 `We couldn’t submit your receipt. Try again.` on server errors.
- The page scrolls to the error message on phones.

## 11. Dependencies

- [Booking management](booking-management.md)
- [Media](media-management.md)
- [Notifications](notification-management.md)
- [Administration](admin-management.md) (settings)

## 12. Known limitations

- No online payment gateway. **Not yet implemented.**
- No check of amount against the price. [KI-13](../debugging/known-issues.md#ki-13)
- RPC `createPaymentReceipt` skips most REST validation. It checks only the receipt image. [KI-07](../debugging/known-issues.md#ki-07)
- Receipt save, booking update, and notifications are not in one transaction. [KI-23](../debugging/known-issues.md#ki-23)
- No record of the balance after a deposit. The second payment is a new receipt. Balance tracking is **not yet implemented**.
- Receipts uploaded before 2026-12-18 can still be in the public bucket.
- If staff upload a receipt for a traveler, the key has the staff user ID. The traveler cannot open that image.

## Related decisions

- [ADR-010: Manual payment verification](../decisions/records/ADR-010-manual-payment-verification.md)
- [ADR-011: Booking status lifecycle](../decisions/records/ADR-011-booking-status-lifecycle.md)
