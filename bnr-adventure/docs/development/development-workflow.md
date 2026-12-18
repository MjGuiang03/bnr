# Development workflow

## Branches

| Branch | Use | Source |
|---|---|---|
| `main` | Main branch | Git configuration |
| `dev` | Current work branch | Git status, 2026-12-18 |

A formal branch policy is **not documented**.

## Daily procedure

1. Get the latest changes from the remote repository.
2. Run `npm install` if `package.json` or `package-lock.json` changed.
3. Run `npx prisma migrate deploy` if new folders are in `prisma/migrations/` (database mode only).
4. Start the server with `npm run dev`.
5. Make your change.
6. Do the checks in [Before you commit](#before-you-commit).

## Rules for changes

### Data functions

The browser and the server use two facades with the same function names. When you add or change a data function, change all related files:

1. `src/backend/data/prisma/`: database implementation.
2. `src/shared/localStore/index.ts`: browser-storage implementation.
3. `src/backend/data/index.ts`: add the name to the export list.
4. `src/frontend/data/rpc.ts`: add the browser function that calls `rpc('<name>', ...)`.
5. `src/frontend/data/client.ts`: add the name to the export list.
6. `src/app/api/rpc/route.ts`: add a handler with the correct access check.

> **WARNING:** If you add a handler to `src/app/api/rpc/route.ts` with no access check, any visitor can call it. Use `needUser`, `ownBooking`, `selfOrStaff`, `needStaff`, or `needAdmin`.

### Business rules

Put price, capacity, and status rules in `src/backend/data/prisma/`. Do not trust values from the browser. See [ADR-009](../decisions/records/ADR-009-server-computed-price-and-capacity.md).

### Database schema

1. Edit `prisma/schema.prisma`.
2. Run `npx prisma migrate dev --name <short_name>`. This makes a new folder in `prisma/migrations/` and applies it to your development database.
3. Commit the schema and the new migration folder together.
4. Update [database schema](../database/database-schema.md).

> **CAUTION:** Do not run `npx prisma migrate dev` against the production database. It can reset the database. Use `npx prisma migrate deploy` for production.

### Error messages

Show only safe messages to users. Use `friendlyError` in `src/frontend/lib/friendlyError.ts` in admin pages. Write the real error with `console.error` on the server. See [ADR-019](../decisions/records/ADR-019-friendly-error-messages.md).

### Revenue numbers

Use the functions in `src/shared/lib/revenue.ts`. Do not calculate revenue again in a page. `booking.price` is already the total for all joiners. Do not multiply it by the joiner count.

### Uploads

Use `uploadSizeError` from `src/shared/config/uploadLimits.ts` in the browser for fast feedback. The server checks the same limits in `/api/media/presign`.

## Before you commit

1. Run `npx tsc --noEmit`. Correct all type errors.
2. Run `npm run build`. Make sure that the build is successful.
3. Test the changed flow by hand in the two data modes, if the change touches data. Use the [test cases](../testing/test-cases.md).
4. Update the related documents in `docs/`.
5. Add an entry to the [changelog](../project-history/changelog.md).
6. Make sure that `.env` is not in the commit.

## Commit messages

The commit history uses short English sentences in the imperative, for example `fix booking payment flow`. A formal convention is **not documented**.

## Work with an AI coding assistant

1. Give the assistant `docs/README.md` first.
2. Ask the assistant to read the module document before it changes a module.
3. Ask the assistant to read `docs/decisions/` before a major change.
4. Ask the assistant to update the documents and the changelog after the change.
