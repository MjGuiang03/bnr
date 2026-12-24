# Deployment guide

## Status of this information

The repository has no deployment configuration file and no CI pipeline. Verified: no `vercel.json`, no `Dockerfile`, no `.github/workflows/`.

The application runs on Vercel and the database on Neon. The developer confirmed this on 2026-12-18 ([ADR-027](../decisions/records/ADR-027-hosting-vercel-and-neon.md)). The exact Vercel project settings are **not documented**.

This guide gives the general procedure for a Next.js application with Prisma. The Vercel steps below are the usual setup. They are **not verified** against the real project settings.

## Build process

| Step | Command | Result |
|---|---|---|
| 1 | `npm ci` (or `npm install`) | Installs packages. `postinstall` runs `prisma generate`, which writes the client to `src/generated/prisma`. It needs no database URL. |
| 2 | `npm run build` | Runs `next build`. Output in `.next/`. |
| 3 | `npm start` | Runs `next start` on port 3000 (default). |

`NEXT_PUBLIC_*` variables must exist **before** step 2. They are put into the browser code at build time.

## Production requirements

1. Database mode: `NEXT_PUBLIC_USE_DATABASE=true`.
2. A PostgreSQL database with all migrations applied.
3. `JWT_SECRET` with 32+ random characters, different from development.
4. Cloudflare R2 set, so receipts are not stored as data URLs.
5. HTTPS. The session cookie is `secure` in production.

> **WARNING:** Do not deploy browser-storage mode for real users. Access control in that mode is in the browser only, and demo accounts with known passwords exist. See [KI-20](../debugging/known-issues.md#ki-20).

## Procedure: first deployment

1. Commit all work. Make sure that `prisma/migrations/` is committed. See [KI-21](../debugging/known-issues.md#ki-21).
2. Make the production database.
3. Set all variables in the host. See [production configuration](production-configuration.md).
4. Apply the migrations from a trusted computer or a build step:

   ```bash
   npx prisma migrate deploy
   ```

5. Seed the first admin and the settings row:

   ```bash
   npx prisma db seed
   ```

   Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the environment of this command. Or copy the generated password from the output. Then remove `SEED_ADMIN_PASSWORD` from the host.

6. Build and start the application (or push to the host).
7. Log in as the admin. Change the password.
8. Open **Admin → Platform settings**. Replace all payment account names, numbers, and QR images with the real values.
9. Remove or hide the sample adventures from the seed if they are not real trips.
10. Do the smoke test below.

> **CAUTION:** The seed and the schema defaults contain sample payment account values. Travelers can send money to wrong accounts if you do not replace them in step 8.

## Procedure: later deployments

1. Read the [changelog](../project-history/changelog.md) for database changes.
2. If a new migration exists, back up the database. See [backup and recovery](backup-and-recovery.md).
3. Run `npx prisma migrate deploy`.
4. Deploy the new build.
5. Do the smoke test.

## Vercel setup (usual steps, not verified against the project)

1. Import the repository in Vercel.
2. Set **Root Directory** to `bnr-adventure`.
3. Framework preset: Next.js. Build command: `npm run build`.
4. Add the environment variables for Production (and Preview if used).
5. Vercel runs `npm install`, which runs `prisma generate`.
6. Run `npx prisma migrate deploy` from your computer with the production `DIRECT_URL` (the Prisma CLI reads it through `prisma.config.ts`, which loads `.env`). A build step for migrations is **not documented**.

## Smoke test after deployment

1. The landing page opens with HTTPS.
2. Register a test user. Log in. Log out.
3. Book a test trip. The payment page shows the real accounts.
4. Upload a test receipt. The image URL is an R2 URL, not `data:`.
5. Log in as admin. Verify the receipt. The booking becomes "Confirmed".
6. Cancel and remove the test booking data, if needed. Do not delete the test adventure if it is a real one.

## Monitoring

No monitoring or error tracking is configured in the code (no Sentry or similar). **Not yet implemented.** Use the host logs. Search for the log prefixes in the [debugging guide](../debugging/debugging-guide.md#server-logs).

## Rollback

- Application: deploy the previous build. On Vercel, this is "Promote to Production" on an earlier deployment (**not verified** for this project).
- Database: Prisma migrations have no automatic "down" step. To undo a migration, restore a backup or write a new migration that reverses the change.

> **CAUTION:** If a new migration added columns that the old build does not know, the old build usually still works. If a migration removed or renamed columns, the old build fails. Check the migration SQL before a rollback.

## Maintenance procedures

| Task | Frequency | Procedure |
|---|---|---|
| Database backup | Before each migration. Regular schedule: **not documented**. | [Backup and recovery](backup-and-recovery.md) |
| Rotate `JWT_SECRET` | If it leaks | Change the value. Redeploy. All users log in again. |
| Rotate R2 and Resend keys | If they leak | Make new keys in Cloudflare and Resend. Update the host. Redeploy. |
| Package updates | Not documented | Run `npm outdated`. Update. Run type check and build. Test. |
| Review audit logs | Not documented | `/admin/audit-logs` |
