# Production configuration

Variable descriptions are in [environment setup](../development/environment-setup.md). This document gives the production values to use. It does not contain secret values.

## Required variables

| Variable | Production value |
|---|---|
| `NEXT_PUBLIC_USE_DATABASE` | `true` |
| `DATABASE_URL` | Production connection string. Use a pooled connection if the host runs many server instances (for example serverless). |
| `DIRECT_URL` | Direct (not pooled) production connection string, for migrations |
| `JWT_SECRET` | New random value, 32+ characters. Not the development value. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | Production bucket and keys |
| `R2_PRIVATE_BUCKET_NAME` | Private production bucket for payment receipts |

## Optional variables

| Variable | Production value |
|---|---|
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | `true` when email is set and tested |
| `RESEND_API_KEY` | Production key |
| `EMAIL_FROM` | Address on a domain that is verified in Resend |
| `APP_URL` | Public site URL with `https://`, no slash at the end |
| `CRON_SECRET` | Long random string. Needed for the daily reminders in `vercel.json` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | The same pair as local `.env`. Never change after launch. |
| `VAPID_SUBJECT` | `mailto:` your real support address |
| `NEXT_PUBLIC_ENABLE_ADMIN_TODO` | `true` or `false`, as the owner prefers |

## Variables to remove after setup

| Variable | Reason |
|---|---|
| `SEED_ADMIN_PASSWORD` | Needed only one time for the seed |

## Security settings in the code

| Setting | Value | File |
|---|---|---|
| Session cookie `secure` | `true` when `NODE_ENV=production` | `src/backend/auth/session.ts` |
| Session cookie `httpOnly` | `true` | Same |
| Session cookie `sameSite` | `lax` | Same |
| Session lifetime | 7 days | Same |
| Password hash | bcrypt, cost 10 | `src/backend/auth/password.ts` |
| Upload URL lifetime | 300 seconds | `src/backend/services/r2.ts` |
| Receipt view link lifetime | 60 seconds | `src/app/api/media/private/route.ts` |
| Prisma log level | `error` | `src/backend/db/prisma.ts` |

## Cloudflare R2 bucket

The site uses two buckets ([ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md)).

| Setting | Public bucket (`R2_BUCKET_NAME`) | Private bucket (`R2_PRIVATE_BUCKET_NAME`) |
|---|---|---|
| Public access | Required for `R2_PUBLIC_URL` (r2.dev URL or a custom domain) | **Off.** Do not add a public URL or custom domain. |
| CORS | Allow `PUT` from the production origin, header `Content-Type` | Allow `PUT` and `GET` from the production origin, header `Content-Type` |
| Folders | `landing-videos`, `adventure-videos`, `adventure-images`, `qr` | `receipts/<userId>/` |

The same API keys must have access to both buckets.

> **CAUTION:** Receipts uploaded before 2026-12-18 can be in the public bucket under `receipts/`. Move or delete them by hand if needed.

## Next.js configuration (`next.config.js`)

| Setting | Value | Note |
|---|---|---|
| `images.remotePatterns` | `images.unsplash.com`, `**.r2.dev`, `**` (any https host) | [KI-06](../debugging/known-issues.md#ki-06) |
| `headers()` | Cache headers for `/api/adventures`, `/api/videos` | Routes do not exist. [KI-06](../debugging/known-issues.md#ki-06) |

## Platform settings (in the database)

After deployment, set these in **Admin → Platform settings**:

- Organization name, tagline, support email, emergency hotline.
- All payment account names and numbers.
- QR images.
- Deposit percentage.
- Cancellation policy.

## Checklist

1. `NEXT_PUBLIC_USE_DATABASE=true` before the build.
2. `JWT_SECRET` is new and strong.
3. Migrations are applied.
4. Admin password is changed.
5. Payment accounts are real values.
6. R2 upload and display work.
7. HTTPS works.
8. `.env` is not in the repository.
