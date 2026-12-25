# Troubleshooting

Each entry gives the problem, symptoms, possible cause, related files, steps to reproduce, solution, and verification. The causes come from reading the code. Where a cause is a conclusion and was not tested, the entry says so.

## Login always fails with status 500

| Item | Value |
|---|---|
| Symptoms | Login and registration show `We couldn’t sign you in. Try again.` All users look logged out. |
| Possible cause | `JWT_SECRET` is missing or has fewer than 32 characters. |
| Files | `src/backend/auth/session.ts`, `.env` |
| Reproduce | Remove `JWT_SECRET`. Restart. Log in. |
| Solution | Set `JWT_SECRET` to a random value with 32+ characters. Restart the server. |
| Verification | Login returns 200. The server log has no `JWT_SECRET` error. |

## Admin page sends me to `/home`

| Item | Value |
|---|---|
| Symptoms | `/admin` redirects to `/home`. |
| Possible cause | The role in the session JWT is not `ADMIN`. The role was changed after login. |
| Files | `src/proxy.ts`, `src/backend/auth/session.ts` |
| Solution | Log out and log in again. Make sure that the database role is `ADMIN`. |
| Verification | `/admin` opens. |

## Admin page opens the login panel

| Item | Value |
|---|---|
| Symptoms | `/admin` goes to `/?auth=login&next=/admin`. |
| Possible cause | No `bnr-token` cookie, expired JWT, or a different `JWT_SECRET` than the one that signed the cookie. |
| Solution | Log in again. |

## Public page shows old trip data

| Item | Value |
|---|---|
| Symptoms | `/`, `/adventures` or a trip page shows a trip as it was before a change. |
| Possible cause | The data was changed outside the application (Prisma Studio, SQL), so no cache tag was dropped. The pages are made again every 5 minutes, but from the same cached data. |
| Files | `src/backend/data/cached.ts`, `src/backend/data/publicPages.ts` |
| Solution | Save the trip once in the admin pages (this drops the `adventures` tag), or deploy again. |
| Verification | The page shows the change on the next load. |

## Change to `NEXT_PUBLIC_*` has no effect

| Item | Value |
|---|---|
| Possible cause | `NEXT_PUBLIC_*` values are fixed at build time. |
| Solution | Restart `npm run dev`. In production, build and deploy again. |

## Booking fails with "This departure is sold out" but seats look free

| Item | Value |
|---|---|
| Possible cause | `bookedSlots` is higher than the real joiner count. For example, bookings were deleted in the database tool. |
| Solution | See [Seat count is incorrect](#seat-count-is-incorrect). |

## Seat count is incorrect

| Item | Value |
|---|---|
| Symptoms | `bookedSlots` does not match the joiners of bookings that are not cancelled. |
| Possible causes | Direct database edits. A cancelled booking set back to another status ([KI-26](known-issues.md#ki-26)). Parallel bookings ([KI-15](known-issues.md#ki-15)). |
| Files | `src/backend/data/prisma/` (`createBooking`, `updateBookingStatus`) |
| Reproduce | Run the seat counter query in the [debugging guide](debugging-guide.md#data-consistency-checks). |
| Solution | Back up the database. Then correct `bookedSlots` and `status` of the batch by hand with the real joiner count. Get approval from the business owner first. |
| Verification | The query returns no rows. |

> **CAUTION:** A manual `UPDATE` changes production data. Make a backup first. See [backup and recovery](../deployment/backup-and-recovery.md).

## Booking shows "Awaiting deposit" after the traveler paid

| Item | Value |
|---|---|
| Possible causes | The traveler did not submit the receipt form. Or the receipt was rejected (`paymentStatus = rejected`). |
| Files | `src/app/(member)/bookings/[id]/page.tsx`, `src/app/(member)/bookings/[id]/payment/page.tsx` |
| Solution | Look for receipts on `/admin/bookings`. If none, ask the traveler to submit again. |

## Upload fails with status 503

| Item | Value |
|---|---|
| Possible cause | R2 variables are not set. For a receipt, `R2_PRIVATE_BUCKET_NAME` is not set. The payment page then saves the receipt as a data URL, so the 503 does not stop payment. |
| Solution | Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`. For receipts, also set `R2_PRIVATE_BUCKET_NAME`. Restart. |

## Upload fails with status 413

| Item | Value |
|---|---|
| Possible cause | Video is larger than 100 MB, or image is larger than 10 MB. |
| Solution | Compress the video (the message names HandBrake preset "Fast 1080p30"). Resize the image. |

## Upload works but the file does not show

| Item | Value |
|---|---|
| Possible cause | `R2_PUBLIC_URL` is empty. `buildR2PublicUrl` then returns `/<key>`, which is not a real file on the site. Or the bucket is not public. |
| Solution | Set `R2_PUBLIC_URL` to the public bucket URL. Make the bucket public, or use a public custom domain. |

## Browser `PUT` to R2 fails (CORS error)

| Item | Value |
|---|---|
| Possible cause | The R2 bucket has no CORS rule for the site origin. |
| Solution | In Cloudflare, add a CORS rule: allowed origin = site URL, allowed method = `PUT`, allowed header = `Content-Type`. |

## Password reset email does not arrive

| Item | Value |
|---|---|
| Possible causes | `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` is not `true`. `RESEND_API_KEY` or `EMAIL_FROM` is empty. The sender domain is not verified in Resend. |
| Files | `src/shared/config/features.ts`, `src/backend/services/email.ts` |
| Solution | Read the server log. `[email not configured]` means the email was printed, not sent. Correct the variables. |
| Verification | The email arrives. The link opens `/reset-password`. |

## Reset link says "expired or was already used"

| Item | Value |
|---|---|
| Possible causes | More than 1 hour passed. The link was used. A newer link was requested, which cancels older links. |
| Solution | Request a new link. Use the newest email. |

## Migration fails

| Item | Value |
|---|---|
| Symptoms | `npx prisma migrate deploy` stops with an error. |
| Possible causes | `DIRECT_URL` is wrong. The database already has the tables (made without Migrate). A migration was edited after it was applied. |
| Solution | Run `npx prisma migrate status`. If the tables exist from an earlier `db push`, use `npx prisma migrate resolve --applied <migration_name>` for each migration that matches the database. Get help before you do this on production. |

> **WARNING:** Do not run `npx prisma migrate reset` on a database with real data. It deletes all data.

## Prisma Client is out of date

| Item | Value |
|---|---|
| Symptoms | TypeScript errors on new columns. Runtime error "Unknown argument". |
| Solution | Run `npx prisma generate`. Restart `npm run dev`. |

## A review shows two times

| Item | Value |
|---|---|
| Cause | [KI-25](known-issues.md#ki-25), fixed. Reviews saved before the fix can exist two times. |
| Solution | Find them with the duplicate-review query in the [debugging guide](debugging-guide.md#data-consistency-checks). Delete the extra row. |

## Announcement stays unread

| Item | Value |
|---|---|
| Cause | [KI-02](known-issues.md#ki-02) |

## `npm run lint` asks questions

| Item | Value |
|---|---|
| Cause | No ESLint configuration. [KI-11](known-issues.md#ki-11) |
