# ADR-026: Private bucket for payment receipts

- Date: 2026-12-18
- Status: Accepted
- Category: Security
- Changes part of ADR-013: receipts no longer go to the public bucket. ADR-013 still applies to videos, photos and QR images.

## Context
Receipt images went to the public R2 bucket. Anyone with the URL could open a receipt. A receipt can show a name, an account number and an amount. See [ADR-013](ADR-013-r2-presigned-direct-upload.md) and [KI-07](../../debugging/known-issues.md#ki-07).

## Options Considered
1. Keep receipts in the public bucket.
2. Keep receipts in a separate private bucket. Open them through short-lived signed links.

## Decision
Use a private bucket (option 2).

- New environment variable `R2_PRIVATE_BUCKET_NAME`. Do not turn on public access for that bucket.
- `POST /api/media/presign` with folder `receipts` signs an upload to the private bucket. The key is `receipts/<userId>/<time>-<name>`. The response has `uploadUrl`, `key` and `viewUrl`. It has no public URL.
- If the private bucket is not set, the presign route returns HTTP 503. The payment page then keeps the image as a data URL. Receipts never go to the public bucket.
- `GET /api/media/private?key=...` opens a receipt. It needs a session. Staff can open all receipts. A traveler can open only keys under `receipts/<their id>/`. The route redirects to a signed link that expires after 60 seconds. It sends `Cache-Control: private, no-store`.
- `resolveReceiptUpload` in `src/backend/services/receipts.ts` checks every receipt submission. `POST /api/bookings/[id]/payment` and the RPC function `createPaymentReceipt` both use it:
  - With `r2Key`: the key must start with `receipts/<uploader id>/`. The server sets `receiptUrl` to the view path.
  - Without `r2Key`: `receiptUrl` must be a JPEG, PNG or WebP data URL of 5,000,000 characters or less.
  - Other values get HTTP 400 (REST) or 403 (RPC).

## Rationale
The developer chose "private" on 2026-12-18. The [decisions list](../README.md#decisions-that-need-developer-confirmation) had asked if a public bucket was acceptable for receipts. A receipt has payment details, so only the traveler and staff must see it.

## Advantages
- A receipt URL alone does not give access.
- A client cannot set `receiptUrl` to an outside site.
- The RPC path stores the booking owner as `userId`. It does not trust the value from the browser.

## Disadvantages and Trade-offs
- One more bucket to create and configure. It needs a CORS rule that allows `PUT` from the site.
- Each receipt view calls the application server once, then R2.
- Receipts submitted before this change keep their public URLs. Move or delete those objects by hand if needed.
- If staff upload a receipt for a traveler, the key has the staff user ID. The traveler then cannot open that image.

## Consequences
- Set `R2_PRIVATE_BUCKET_NAME` in production. Without it, receipts are stored in the database as data URLs.
- A new receipt feature must use `resolveReceiptUpload` and the private view route.

## Related Components
- `src/backend/services/r2.ts` (`isR2PrivateConfigured`, `createR2PresignedReadUrl`)
- `src/backend/services/receipts.ts`
- `src/app/api/media/presign/route.ts`, `src/app/api/media/private/route.ts`
- `src/app/api/bookings/[id]/payment/route.ts`, `src/app/api/rpc/route.ts`
- `src/app/(member)/bookings/[id]/payment/page.tsx`

## References
- [Media management](../../modules/media-management.md)
- [Payment management](../../modules/payment-management.md)
- [Production configuration](../../deployment/production-configuration.md#cloudflare-r2-bucket)
