# Media and videos module

## 1. Overview

This module uploads files to Cloudflare R2 and manages videos. The browser uploads each file directly to R2 with a presigned URL. The server only signs the URL.

## 2. Responsibilities

- Sign upload URLs with a fixed file size and type.
- Limit file size and type.
- Limit travelers to the `receipts` folder.
- Delete R2 objects (admin).
- Manage video records for the landing page and for adventure pages.

## 3. Source files

| File | Content |
|---|---|
| `src/backend/services/r2.ts` | `isR2Configured`, `isR2PrivateConfigured`, `createR2PresignedUploadUrl`, `createR2PresignedReadUrl`, `deleteR2Object`, `buildR2PublicUrl` |
| `src/backend/services/receipts.ts` | `receiptKeyPrefix`, `privateReceiptViewUrl`, `receiptViewUrl`, `isReceiptKey`, `resolveReceiptUpload` |
| `src/shared/config/uploadLimits.ts` | `MAX_VIDEO_BYTES` = 100 MB, `MAX_IMAGE_BYTES` = 10 MB, `uploadSizeError`, `formatMB` |
| `src/app/api/media/presign/route.ts` | `POST`: sign an upload URL |
| `src/app/api/media/route.ts` | `DELETE`: delete an R2 object |
| `src/app/api/media/private/route.ts` | `GET`: open a receipt through a 60-second signed link |
| `src/app/api/media/receipt/route.ts` | `GET`: open a receipt by ID (private bucket, inline image, or older link) |
| `src/app/admin/videos/page.tsx` | Video list (12 a page, filter by placement), upload, show or hide, delete. The tiles use `preload="none"`: a video downloads only when played. |
| `src/frontend/components/admin/AdventureMediaFields.tsx` | Adventure photo and video upload |
| `src/app/admin/settings/page.tsx` | QR image upload |
| `src/app/(member)/bookings/[id]/payment/page.tsx` | Receipt upload |
| `src/frontend/components/adventures/AdventureGallery.tsx` | Shows photos and video on the detail page. On wide screens the thumbnail strip loads 96 px copies through `next/image`; the main view keeps the photo's own address |

## 4. Important functions

| Function | Behavior |
|---|---|
| `createR2PresignedUploadUrl({ key, contentType, contentLength, expiresInSeconds, private })` | Signs a `PutObjectCommand`. The URL is valid for 300 seconds by default. `ContentLength` is in the signature, so R2 refuses a file of a different size (code comment). With `private: true`, it uses the private bucket and returns `publicUrl: null`. |
| `createR2PresignedReadUrl(key, expiresInSeconds = 60)` | Signs a `GetObjectCommand` for the private bucket. |
| `resolveReceiptUpload({ receiptUrl, r2Key }, uploaderId)` | Checks a receipt submission. Returns `{ receiptUrl, r2Key }` or `{ error }`. See [payment management](payment-management.md#receipt-storage). |
| `deleteR2Object(key)` | Deletes the object. Does nothing if R2 is not set. |
| `buildR2PublicUrl(key)` | `R2_PUBLIC_URL/key`, or `/key` if `R2_PUBLIC_URL` is empty. |
| `uploadSizeError(contentType, size)` | Returns a message if the file is too large, or `null`. |

## 5. Database dependencies

- `Video`: `videoUrl`, `r2Key`, `placement`, `adventureId`, `active`.
- URLs are also saved in `Adventure.imageUrl`, `Adventure.images`, `Adventure.videoUrl`, `PaymentReceipt.receiptUrl`, and the QR columns of `SystemConfig`.

## 6. API endpoints

| Method | Path or RPC | Access |
|---|---|---|
| POST | `/api/media/presign` | User. Non-admins: folder `receipts` only. |
| GET | `/api/media/private?key=<key>` | Staff, or the traveler who uploaded the receipt |
| GET | `/api/media/receipt?id=<receiptId>` | Staff, or the traveler whose booking it is |
| DELETE | `/api/media?key=<key>` | Admin |
| RPC | `getAllVideos` | Public (non-staff: active only) |
| RPC | `createVideo`, `updateVideo`, `deleteVideo` | Admin. Not audited. |
| RPC | `getAdventureOptions` | Admin. Trip picker of the add form. |

See [API reference](../api/api-reference.md#media).

## 7. Inputs and outputs

`POST /api/media/presign` body:

```json
{ "filename": "kayapa.mp4", "contentType": "video/mp4", "size": 52428800, "folder": "adventure-videos" }
```

Response `200`:

```json
{ "uploadUrl": "https://<account>.r2.cloudflarestorage.com/...", "publicUrl": "https://pub-xxxx.r2.dev/adventure-videos/1700000000000-kayapa.mp4", "key": "adventure-videos/1700000000000-kayapa.mp4" }
```

## 8. Validation rules

| Rule | Status |
|---|---|
| User is logged in | 401 |
| R2 is set (folder `receipts`: the private bucket is set) | 503 |
| `filename` and `contentType` are present | 400 |
| `size` is a positive integer | 400 |
| Video 100 MB or less, image 10 MB or less | 413 |
| `contentType` is `video/mp4`, `video/webm`, `video/quicktime`, `image/jpeg`, `image/png`, or `image/webp` | 400 |
| Non-admin and folder is not `receipts` | 403 |

The server changes the file name to lower case and replaces other characters with `-`. It removes unsafe characters from the folder. The key is `<folder>/<timestamp>-<name>`. For folder `receipts`, the key is `receipts/<userId>/<timestamp>-<name>` in the private bucket.

## 9. Business logic

### Folders used by the pages

| Folder | Used by |
|---|---|
| `receipts` | Payment page. Private bucket only ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)). |
| `landing-videos` | Videos page, placement `landing` |
| `adventure-videos` | Videos page, placement `adventure`. Also the adventure highlight video (`AdventureMediaFields`). |
| `adventure-images` | Adventure cover and gallery photos (`AdventureMediaFields`) |
| `qr` | QR images on the settings page |

### Video placement

- `landing`: the landing page shows the video. `adventureId` is set to `null`.
- `adventure`: the adventure detail page shows the video (`getAllVideos({ placement: 'adventure', adventureId, activeOnly: true })`).

### Upload flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as /api/media/presign
  participant R as Cloudflare R2
  participant D as Data layer

  B->>B: uploadSizeError() check
  B->>S: POST {filename, contentType, size, folder}
  S->>S: Check session, size, type, folder
  S-->>B: {uploadUrl, publicUrl, key}
  B->>R: PUT file (Content-Type)
  R-->>B: 200
  B->>D: Save publicUrl (and key) in a record
```

### Delete

When an admin deletes a video, the videos page calls RPC `deleteVideo`. When that succeeds and the video has an `r2Key`, the page then calls `DELETE /api/media?key=...`. The file goes last, so a failed delete never leaves a video without its file. An error from the file delete is ignored (R2 may not be set up locally).

## 10. Error handling

- Presign and delete return `error.message` on a 500 error. This can show internal text. [KI-22](../debugging/known-issues.md#ki-22)
- Both R2 buckets must allow `PUT` from the site origin (CORS). The CORS configuration is **not documented** in the repository.

## 11. Dependencies

- [Adventure management](adventure-management.md)
- [Payment management](payment-management.md)
- [Administration](admin-management.md)

## 12. Known limitations

- Replaced adventure photos are not deleted from R2. **Not verified.**
- No video compression on the server. The limit message tells the admin to use HandBrake preset "Fast 1080p30".
- Upload URLs expire after 300 seconds. A slow upload of a large video can fail. **Not verified.**
