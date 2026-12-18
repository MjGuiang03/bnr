# ADR-013: Cloudflare R2 with presigned direct uploads

- Date: Unknown. `src/backend/services/r2.ts` first appears in commit `4045320` (2026-12-15).
- Status: Accepted. Receipt storage changed by [ADR-026](ADR-026-private-bucket-for-payment-receipts.md) (2026-12-18).
- Category: Technology / Architecture

## Context
Admins upload videos (drone footage) and photos. Travelers upload receipt images.

## Options Considered
Not documented. `PRODUCT.md` says "S3 media storage".

## Decision
Store files in Cloudflare R2 through the S3 API. The server signs a `PUT` URL. The browser uploads the file directly to R2. The exact file size is signed into the URL.

## Rationale
Partly documented. Comment in `src/backend/services/r2.ts`: the size is "Signed into the URL, so R2 rejects an upload of any other size." The reason to choose R2 is not documented.

## Advantages
- Large files do not pass through the application server.
- The server limits type, size, and folder before it signs.

## Disadvantages and Trade-offs
- The bucket needs CORS rules (not in the repository).
- Public bucket: receipt URLs are public if known. Fixed for new receipts by ADR-026.
- Without R2, receipts and QR images fall back to data URLs (KI-08).

## Consequences
- Folder names are part of the key: `receipts`, `landing-videos`, `adventure-videos`, `adventure-images`, `qr`.

## Related Components
- `src/backend/services/r2.ts`, `src/app/api/media/presign/route.ts`, `src/app/api/media/route.ts`

## References
- [Media module](../../modules/media-management.md)
