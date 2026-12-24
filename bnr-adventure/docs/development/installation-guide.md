# Installation guide

This guide sets up the application on a new development computer.
All commands run in the `bnr-adventure/` folder, unless the step says a different folder.

## Prerequisites

| Software | Requirement | Purpose |
|---|---|---|
| Git | Any recent version | Get the source code |
| Node.js | 20.19 or later (minimum for Prisma 7; Next.js 16 needs 20.9) | Run the application |
| npm | Comes with Node.js | Install packages |
| PostgreSQL database | Only for database mode | Store data |

## Procedure A: browser-storage mode (quick start)

Use this procedure to see the application quickly. It does not need a database.

1. Get the source code. The application is in the `bnr-adventure/` subfolder of the repository.

2. Go to the application folder:

   ```bash
   cd bnr-adventure
   ```

3. Install the packages:

   ```bash
   npm install
   ```

   This command installs all packages from `package-lock.json`. Then the `postinstall` script runs `prisma generate`. That command makes the Prisma Client from `prisma/schema.prisma`.

4. Make your environment file:

   ```bash
   cp .env.example .env
   ```

5. Open `.env`. Set `JWT_SECRET` to a random value with 32 or more characters.

   > **CAUTION:** If `JWT_SECRET` has fewer than 32 characters, login and registration fail with status 500. The server log shows `JWT_SECRET is missing or shorter than 32 characters.`

   One method to make a random value:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

6. Make sure that `NEXT_PUBLIC_USE_DATABASE=false`.

7. Start the development server:

   ```bash
   npm run dev
   ```

8. Open `http://localhost:3000` in a browser.

Result: the application runs with demo data. Demo accounts are in `defaultUsers` in `src/shared/localStore/index.ts`.

> **NOTE:** In this mode, data is in the browser `localStorage` and in server memory. A server restart deletes the server copy. See [data flow](../workflows/data-flow.md).

## Procedure B: database mode

Use this procedure to work with real data in PostgreSQL.

1. Do steps 1 to 5 of Procedure A.

2. Make a PostgreSQL database. The comment in `.env.example` names Supabase, Neon, or AWS RDS. A local PostgreSQL server also works. **Not verified** with a local server.

3. In `.env`, set these variables. See [environment setup](environment-setup.md).

   - `DATABASE_URL`: the connection string that the application uses.
   - `DIRECT_URL`: a direct (not pooled) connection string. Prisma Migrate uses it.
   - `NEXT_PUBLIC_USE_DATABASE=true`

4. Apply the migrations to the database:

   ```bash
   npx prisma migrate deploy
   ```

   This command applies all folders in `prisma/migrations/` in date order. It does not delete data.

5. Optional: set the first administrator account in `.env`:

   - `SEED_ADMIN_EMAIL`
   - `SEED_ADMIN_PASSWORD`

   If you do not set `SEED_ADMIN_PASSWORD`, the seed script makes a random password. It shows the password one time in the terminal.

6. Put the initial data into the database:

   ```bash
   npx prisma db seed
   ```

   This command runs `node prisma/seed.mjs`. It makes:

   - One `ADMIN` user, if no user has that email.
   - Five sample adventures.
   - Three departure batches, 21, 28, and 35 days after today.
   - The `SystemConfig` row with the default cancellation policy.

   You can run the seed again. It does not change rows that exist.

7. Start the development server:

   ```bash
   npm run dev
   ```

8. Log in at `http://localhost:3000/login` with the administrator account.

9. Change the administrator password in **Settings** after the first login.

## Optional: Cloudflare R2

Set the five `R2_*` variables in `.env` to enable video and photo uploads. See [media module](../modules/media-management.md).

If R2 is not set:

- Video and adventure photo uploads fail with status 503.
- Payment receipt and QR uploads are kept as data URLs in the database or in `localStorage`.

## Optional: email authentication

1. Set `NEXT_PUBLIC_USE_DATABASE=true`.
2. Set `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=true`.
3. Set `RESEND_API_KEY`, `EMAIL_FROM`, and `APP_URL`.
4. Restart `npm run dev`.

If `RESEND_API_KEY` or `EMAIL_FROM` is empty, the server writes each email to the terminal. You can copy the link from there to test.

## Commands

| Command | Purpose |
|---|---|
| `npm install` | Install packages and generate the Prisma Client |
| `npm run dev` | Start the development server on port 3000 with hot reload |
| `npm run build` | Make a production build in `.next/` |
| `npm start` | Start the production build |
| `npm run lint` | Run ESLint 9 with `eslint.config.mjs`. `next build` no longer lints. |
| `npx prisma generate` | Make the Prisma Client again after a schema change |
| `npx prisma migrate deploy` | Apply migrations that are not applied |
| `npx prisma migrate dev --name <name>` | Make a new migration from schema changes (development only) |
| `npx prisma db seed` | Run `prisma/seed.mjs` |
| `npx prisma studio` | Open a browser tool to see and edit the database |
| `npx tsc --noEmit` | Check the TypeScript types without a build |

## Test commands

The project has no automated tests. No `test` script exists in `package.json`. See [testing guide](../testing/testing-guide.md).

## Verification

1. The home page opens at `http://localhost:3000`.
2. The adventure list shows sample adventures.
3. You can log in.
4. In database mode, `/admin` opens for the administrator.
