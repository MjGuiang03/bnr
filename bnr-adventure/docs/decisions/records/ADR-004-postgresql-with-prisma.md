# ADR-004: PostgreSQL with Prisma ORM

- Date: Unknown. `prisma/schema.prisma` first appears in commit `4045320` (2026-12-15). First migration folder is dated 2026-12-16.
- Status: Accepted
- Category: Database / Technology

## Context
Real users need permanent, shared data with server-side checks.

## Options Considered
Not documented. `.env.example` names Supabase, Neon, or AWS RDS as possible PostgreSQL hosts.

## Decision
Use PostgreSQL. Use Prisma 6 for the schema, migrations, client, and seed.

## Rationale
Original reasoning not documented.

## Advantages
- Typed database client.
- Versioned migrations in `prisma/migrations/`.
- Interactive transactions (used by `createBooking`).

## Disadvantages and Trade-offs
- The client must be generated (`postinstall`).
- `DIRECT_URL` is needed for migrations with a pooled connection.

## Consequences
- All database code is in `src/backend/data/prisma/` and a few auth routes.

## Related Components
- `prisma/schema.prisma`, `src/backend/db/prisma.ts`, `src/backend/data/prisma/`

## References
- [Database schema](../../database/database-schema.md)
