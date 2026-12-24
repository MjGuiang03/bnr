# ADR-031: Upgrade to Next.js 16 and Prisma 7, not Prisma 8

- Date: 2026-12-24
- Status: Accepted
- Category: Technology
- Changes: the versions in [ADR-001](ADR-001-nextjs-app-router-monolith.md) and [ADR-004](ADR-004-postgresql-with-prisma.md)

## Context
`npm audit` reported 5 high-severity issues before launch: `postcss` inside Next.js 15, and `effect` and `deepmerge-ts` inside the Prisma 6 CLI. None runs in the live site, but the fixes need new major versions. The developer chose to upgrade before launch, while no real users depend on the site.

## Options Considered
1. Stay on Next.js 15 and Prisma 6.
2. Next.js 16 and Prisma 8.
3. Next.js 16 and Prisma 7.

## Decision
Use option 3, with npm `overrides` for the CLI-only packages that Prisma 7 still flags.

- Next.js 16.5.3, React 19.3.1. `src/middleware.ts` is now `src/proxy.ts` (export `proxy`, Node.js runtime). `<html data-scroll-behavior="smooth">` keeps smooth scrolling off during page changes.
- ESLint 9 with `eslint.config.mjs` (flat config). `next lint` is gone and `next build` no longer lints. The new React rules from eslint-plugin-react-hooks 7 (`set-state-in-effect`, `refs`, `purity`, `static-components`) are warnings until the pages are refactored.
- Prisma 7.10.1: generator `prisma-client`, output `src/generated/prisma` (not committed, made by `postinstall`). The app connects through `@prisma/adapter-pg` with the pooled `DATABASE_URL` and the Prisma 6 timeouts. `prisma.config.ts` loads `.env`, points the CLI at `DIRECT_URL`, and runs the seed with `tsx`.
- `overrides` in `package.json`: `effect` ^3.22.6, `mysql2` ^3.27.0, `cross-spawn` ^7.1.2. These are only in the Prisma CLI and ESLint. `npm audit` reports 0 vulnerabilities.

## Rationale
Prisma 8 has no `PrismaClient` and a new query API, so every database call would need rewriting. Prisma 7 keeps the query API, so only the client setup changed.

## Verification (2026-12-24)
Typecheck, lint (0 errors), production build, and an end-to-end run against the Neon database (28 checks: booking, payment, cancel, reactivate, reviews and access rules) all pass on the upgraded stack.

## Consequences
- Node.js 20.19 or later is required (Prisma 7).
- `pg` prints a warning that `sslmode=require` is treated as `verify-full`. Use `sslmode=verify-full` in `DATABASE_URL` and `DIRECT_URL` to say so explicitly.
- Remove the overrides when Prisma ships patched dependencies, or when moving to Prisma 8.
