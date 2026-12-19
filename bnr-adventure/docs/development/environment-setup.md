# Environment setup

The application reads its configuration from environment variables.
For local development, put them in `bnr-adventure/.env`. The file `.env.example` is the template.

> **WARNING:** Do not commit `.env`. The `.gitignore` file excludes `.env` and `.env*.local`. Do not copy secret values into documents, issues, or chat messages.

> **NOTE:** Variables that start with `NEXT_PUBLIC_` are put into the browser code at build time. After you change one, restart `npm run dev`, or build again for production. Do not put secrets in a `NEXT_PUBLIC_` variable.

## Variables

### Database

| Variable | Required | Read by | Description |
|---|---|---|---|
| `DATABASE_URL` | Database mode | `prisma/schema.prisma`, `src/backend/db/prisma.ts` | PostgreSQL connection string for the application. It can be a pooled connection. |
| `DIRECT_URL` | Database mode | `prisma/schema.prisma` | Direct PostgreSQL connection string. Prisma Migrate uses it. |

### Session

| Variable | Required | Read by | Description |
|---|---|---|---|
| `JWT_SECRET` | Yes, in all modes | `src/backend/auth/session.ts` | Key that signs the session JWT. It must have 32 or more characters. If it is shorter, `secretKey()` throws an error. |

> **CAUTION:** If you change `JWT_SECRET`, all sessions become invalid. All users must log in again.

### Cloudflare R2

| Variable | Required | Read by | Description |
|---|---|---|---|
| `R2_ACCOUNT_ID` | For uploads | `src/backend/services/r2.ts` | Cloudflare account ID. Makes the endpoint `https://<id>.r2.cloudflarestorage.com`. |
| `R2_ACCESS_KEY_ID` | For uploads | `src/backend/services/r2.ts` | R2 API access key ID. |
| `R2_SECRET_ACCESS_KEY` | For uploads | `src/backend/services/r2.ts` | R2 API secret key. |
| `R2_BUCKET_NAME` | For uploads | `src/backend/services/r2.ts` | Bucket name. Default: `bnr-adventure-media`. |
| `R2_PUBLIC_URL` | For uploads | `src/backend/services/r2.ts` | Public base URL of the bucket. Without it, `buildR2PublicUrl` returns `/<key>`, which does not work. |

| `R2_PRIVATE_BUCKET_NAME` | For receipt uploads | `src/backend/services/r2.ts` | Private bucket for payment receipts. No public access. Without it, receipts are saved as data URLs in the database. [ADR-026](../decisions/records/ADR-026-private-bucket-for-payment-receipts.md) |

`isR2Configured()` returns `true` only when the account ID, access key ID, secret key, and bucket name have values. It does not check `R2_PUBLIC_URL`. `isR2PrivateConfigured()` returns `true` when the account ID, keys, and `R2_PRIVATE_BUCKET_NAME` have values.

### Seed

| Variable | Required | Read by | Description |
|---|---|---|---|
| `SEED_ADMIN_EMAIL` | No | `prisma/seed.mjs` | Email of the first admin. Default: `admin@bnr.ph`. |
| `SEED_ADMIN_PASSWORD` | No | `prisma/seed.mjs` | Password of the first admin. If empty, the script makes a random password and shows it one time. |

### Feature switches

These switches are in `src/shared/config/features.ts`.

| Variable | Default in `.env.example` | Constant | Effect |
|---|---|---|---|
| `NEXT_PUBLIC_USE_DATABASE` | `false` | `USE_DATABASE` | `true` selects database mode. See [system architecture](../overview/system-architecture.md#data-modes). |
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | `false` | `EMAIL_AUTH_ENABLED` | `true` turns on password reset and email verification. It works only when `USE_DATABASE` is also `true`. |
| `NEXT_PUBLIC_ENABLE_ADMIN_TODO` | `false` | `ADMIN_TODO_ENABLED` | `true` shows the "Needs attention" list on the admin dashboard (`src/frontend/components/admin/AdminTodo.tsx`). |

### Email

| Variable | Required | Read by | Description |
|---|---|---|---|
| `RESEND_API_KEY` | For real email | `src/backend/services/email.ts` | Resend API key. If empty, the email is written to the server console. |
| `EMAIL_FROM` | For real email | `src/backend/services/email.ts` | Sender address, for example `Biyahe ni Ray <no-reply@yourdomain.ph>`. |
| `APP_URL` | For email links | `src/backend/services/email.ts` | Base URL in email links. The fallback is `NEXT_PUBLIC_APP_URL`, then `http://localhost:3000`. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | For web push | `src/shared/config/features.ts`, `src/backend/services/push.ts` | Public VAPID key. Make the pair with `npx web-push generate-vapid-keys`. Never change it after launch. |
| `VAPID_PRIVATE_KEY` | For web push | `src/backend/services/push.ts` | Private VAPID key. Secret. |
| `VAPID_SUBJECT` | For web push | `src/backend/services/push.ts` | `mailto:` contact for push services. Empty: the address in `EMAIL_FROM`. |
| `CRON_SECRET` | For daily reminders | `src/app/api/cron/reminders/route.ts` | Long random string. Vercel Cron sends it as `Authorization: Bearer <value>`. If empty, the route refuses every call. |

### Set by the platform

| Variable | Read by | Effect |
|---|---|---|
| `NODE_ENV` | `src/backend/auth/session.ts`, `src/backend/db/prisma.ts` | `production` makes the session cookie `secure`. `development` makes Prisma log warnings and errors. |

## Variables in the code but not in `.env.example`

| Variable | Read by | Note |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `src/backend/services/email.ts` | Fallback for `APP_URL`. |

## Verification

1. Run `npm run dev`.
2. Log in. If the login fails with a `JWT_SECRET` error, correct `JWT_SECRET`.
3. In database mode, open `/admin`. If you see a database error, examine `DATABASE_URL`. See [troubleshooting](../debugging/troubleshooting.md).
