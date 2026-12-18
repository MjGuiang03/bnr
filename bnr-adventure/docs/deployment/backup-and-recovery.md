# Backup and recovery

## Status

The repository has no backup scripts and no backup schedule. **Not documented.** The database provider is Neon (confirmed 2026-12-18, [ADR-027](../decisions/records/ADR-027-hosting-vercel-and-neon.md)). Neon can have its own backup and point-in-time restore features. Confirm them with the project owner.

## What to back up

| Data | Location | Method |
|---|---|---|
| All application data | PostgreSQL | `pg_dump` or the provider's backup |
| Uploaded files | Cloudflare R2 bucket | Copy with an S3-compatible tool. Method **not documented**. |
| Configuration | Host environment variables | Keep a secure copy outside the repository (for example a password manager) |
| Source code and migrations | Git | Commit and push |

Data in browser-storage mode is in each browser. It has no backup.

## Procedure: manual database backup

Run this from a computer with the PostgreSQL client tools. Use the direct connection string.

1. Set the connection string in a shell variable. Do not write it in a file that is in git.

   ```bash
   export BACKUP_URL="<direct connection string>"
   ```

2. Make a backup file in the custom format:

   ```bash
   pg_dump "$BACKUP_URL" --format=custom --no-owner --file=bnr-$(date +%Y%m%d-%H%M).dump
   ```

3. Make sure that the file exists and is not empty.
4. Keep the file in a secure location. It contains personal data (names, phones, emergency contacts, medical notes) and password hashes.

> **WARNING:** A backup file contains personal and medical data. Protect it the same way as the production database.

## Procedure: restore to a new database

Restore to a new, empty database first. Do not restore over production unless you must.

1. Make a new empty PostgreSQL database.
2. Restore:

   ```bash
   pg_restore --no-owner --dbname="<new database connection string>" bnr-YYYYMMDD-HHMM.dump
   ```

3. Run `npx prisma migrate status` against the new database. All migrations must show as applied.
4. Point a test copy of the application to the new database. Make sure that login and bookings work.
5. If the restore is for production, change `DATABASE_URL` and `DIRECT_URL` in the host and redeploy.

## Procedure: restore over the existing database

> **WARNING:** This deletes the current data. All bookings and payments after the backup time are lost. Get approval from the business owner first.

1. Make a backup of the current database first (it can help later).
2. Put the site in maintenance, or stop the application.
3. Run `pg_restore --clean --if-exists --no-owner --dbname="<connection string>" <file>`.
4. Start the application.
5. Do the smoke test in the [deployment guide](deployment-guide.md#smoke-test-after-deployment).

## Recovery of a single record

The application has no undo and no soft delete. To recover one deleted adventure with its bookings:

1. Restore the backup to a new temporary database.
2. Export the needed rows from the temporary database (adventure, batches, bookings, receipts, waivers, reviews, videos).
3. Insert them into production in parent-first order: `Adventure`, `DepartureBatch`, `Booking`, `PaymentReceipt`, `BookingWaiver`, `Review`, `Video`.
4. Correct `DepartureBatch.bookedSlots` if needed.

This procedure is **not tested**.

## Recommendations

These are recommendations, not current practice:

- Make a backup before each `prisma migrate deploy`.
- Use the provider's automatic daily backups and point-in-time restore.
- Test a restore at regular intervals.
- Adventures use soft delete since 2026-12-18 ([ADR-024](../decisions/records/ADR-024-soft-delete-adventures.md)). A deleted trip can be restored: set `deletedAt` to null.
