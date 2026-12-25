# Technology stack

The "Declared" column shows the version range in `package.json`.
The "Installed" column shows the version in `node_modules` on the analysis computer (2026-12-18), where the author examined it.

## Runtime and language

| Technology | Declared | Installed | Purpose | Configuration |
|---|---|---|---|---|
| Node.js | not pinned | v26.13.0 (local) | Runs Next.js and Prisma | No `.nvmrc` or `engines` field. Minimum 20.19 (Prisma 7); Next.js 16 needs 20.9. |
| TypeScript | `^5.4.5` | 5.9.3 | Language for all source files | `tsconfig.json`: `strict: true`, path alias `@/*` to `./src/*` |
| npm | not pinned | 11.20.0 (local) | Package manager | `package-lock.json` |

## Frontend

| Technology | Declared | Installed | Purpose | Where used |
|---|---|---|---|---|
| Next.js | `^16.5.3` | 16.5.3 | Framework: App Router, route handlers, proxy, fonts, images. Builds with Turbopack. | All of `src/app`, `next.config.js` |
| React | `^19.3.1` | 19.3.1 | UI library | All components |
| React DOM | `^19.3.1` | not examined | Renders React in the browser | Through Next.js |
| Tailwind CSS | `^3.4.3` | 3.4.19 | Utility CSS | `tailwind.config.ts`, `src/app/globals.css` |
| PostCSS | `^8.4.38` | not examined | Runs Tailwind and Autoprefixer | `postcss.config.js` |
| Autoprefixer | `^10.4.19` | not examined | Adds browser prefixes | `postcss.config.js` |
| lucide-react | `^1.66.0` | 1.66.0 | Icons | About 45 files |

### Tailwind configuration (`tailwind.config.ts`)

- `future.hoverOnlyWhenSupported: true`. Hover styles apply only on devices with a mouse.
- Custom screen `phone`: `screen and (max-width: 768px)`.
- Custom colors: `forest`, `sand`, `moss`, `clay`, `ink`, `muted`. The `gray`, `emerald`, `amber`, and `rose` scales are replaced.
- Font families `sans` and `display` use CSS variables from `next/font`. The old names `manrope` and `bricolage` map to the same fonts.

## Backend

| Technology | Declared | Installed | Purpose | Where used |
|---|---|---|---|---|
| Next.js route handlers | (Next.js) | | REST and RPC endpoints | `src/app/api/**/route.ts` |
| Next.js proxy (was middleware) | (Next.js) | | Guard for `/admin/*`, and redirect of signed-in users from `/`. Runs on Node.js | `src/proxy.ts` |
| Prisma Client | `^7.10.1` | 7.10.1 | Database access, generated to `src/generated/prisma` (not committed), through `@prisma/adapter-pg` and `pg` | `src/backend/db/prisma.ts`, `src/backend/data/prisma/`, `src/backend/auth/tokens.ts`, auth routes |
| Prisma CLI | `^7.10.1` (dev) | 7.10.1 | Schema, migrations, client generation, seed | `prisma/`, `prisma.config.ts` |
| jose | `^6.3.1` | 6.3.1 | Sign and verify the JWT session. Works in the Edge runtime. | `src/backend/auth/session.ts` |
| bcryptjs | `^2.4.3` | 2.4.3 | Password hashing (cost 10) | `src/backend/auth/password.ts`, `prisma/seed.mjs` |
| @aws-sdk/client-s3 | `^3.1185.0` | 3.1185.0 | S3 API client for Cloudflare R2 | `src/backend/services/r2.ts` |
| @aws-sdk/s3-request-presigner | `^3.1185.0` | not examined | Presigned upload URLs | `src/backend/services/r2.ts` |
| `node:crypto` | (Node.js) | | Random tokens and SHA-256 hashes | `src/backend/auth/tokens.ts`, `prisma/seed.mjs` |

## Database

| Technology | Version | Purpose | Configuration |
|---|---|---|---|
| PostgreSQL | Not documented | Main database | `prisma/schema.prisma`: `provider = "postgresql"`, `url = env("DATABASE_URL")`, `directUrl = env("DIRECT_URL")` |

## Integrations

| Service | Access method | Purpose | Environment variables |
|---|---|---|---|
| Cloudflare R2 | S3 API with presigned PUT URLs | Media storage (public bucket), payment receipts (private bucket) | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, `R2_PRIVATE_BUCKET_NAME` |
| Resend | HTTP `POST https://api.resend.com/emails` with `fetch`. No SDK. | Transactional email | `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` |

## Development tools

| Tool | Declared | Installed | Purpose | Note |
|---|---|---|---|---|
| ESLint | `^9` | 9.39.5 | Lint | `eslint.config.mjs` (flat config). New React rules are warnings for now ([ADR-031](../decisions/records/ADR-031-next-16-and-prisma-7.md)). |
| eslint-config-next | `^16.5.3` | not examined | Next.js lint rules | |
| @types/* | various | | Type definitions | `@types/node`, `@types/react`, `@types/react-dom`, `@types/bcryptjs`, `@types/jsonwebtoken` |
| Test framework | none | | | No test framework is installed. |

## Packages that the code does not use

The source code in `src/` and `prisma/` does not import these packages. Verified by search on 2026-12-18.

| Package | Note |
|---|---|
| `jsonwebtoken`, `@types/jsonwebtoken` | Replaced by `jose`. |
| `react-hook-form` | Forms use `useState`. |
| `zod` | Validation is written by hand in each route. |
| `@hookform/resolvers` | Depends on the two packages above. |

See [future improvements](../project-history/future-improvements.md).

## Fonts and images

- `next/font/google` downloads Schibsted Grotesk and Figtree at build time. The site then serves them itself.
- `next.config.js` allows remote images from `images.unsplash.com`, `**.r2.dev`, and any `https` host (`hostname: '**'`).

## Hosting

The code does not contain a hosting configuration file (for example, `vercel.json`).
These items refer to a host:

- `src/backend/auth/session.ts`: the error message says "Set it in .env and on Vercel."
- `src/shared/config/features.ts`: "Set these in .env (and on Vercel)."
- Commit `1a9cab9`: "Fix Vercel build".
- `src/shared/config/features.ts` and `src/frontend/data/client.ts` name "Neon Postgres".

The developer confirmed on 2026-12-18: the host is Vercel and the database is Neon. See [ADR-027](../decisions/records/ADR-027-hosting-vercel-and-neon.md).

## Root folder package

The git root (`BNR/`) has its own `package.json` with only `autoprefixer` `^10.6.2` in `devDependencies`. The purpose is **not documented**. The application does not need it.

## Related documents

- [Technology decisions](../decisions/technology-decisions.md)
- [Environment setup](../development/environment-setup.md)
