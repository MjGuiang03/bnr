# ADR-021: Upload limits of 100 MB for video and 10 MB for images

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Feature

## Context
Admins upload drone footage. Travelers upload phone screenshots.

## Options Considered
Not documented.

## Decision
`src/shared/config/uploadLimits.ts`: video 100 MB, image 10 MB. The browser checks for fast feedback. `/api/media/presign` enforces the limit. The payment page resizes receipts to 1600 px JPEG.

## Rationale
Partly documented. Comment: "Large drone footage must be compressed before upload, e.g. HandBrake preset 'Fast 1080p30'." Payment page comment: resizing "keeps reference numbers readable, cuts phone screenshots to a few hundred KB." The exact limit values have no documented reason.

## Advantages
- Controls storage use and upload time.

## Disadvantages and Trade-offs
- Admins must compress videos before upload.

## Consequences
- Change the limit in one file only.

## Related Components
- `src/shared/config/uploadLimits.ts`, `src/app/api/media/presign/route.ts`, `src/app/(member)/bookings/[id]/payment/page.tsx`

## References
- [Media module](../../modules/media-management.md)
