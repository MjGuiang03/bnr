# ADR-022: Registration always makes a traveler account

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Security

## Context
Three roles exist: `USER`, `COORDINATOR`, `ADMIN`.

## Options Considered
Not documented.

## Decision
`POST /api/auth/register` always makes `USER`. Only an admin makes staff accounts (`POST /api/admin/users`) or changes roles. An admin cannot change their own role.

## Rationale
Partly documented. Code comment: "Always a traveler account; roles are changed by an admin." The reason for the own-role rule is not documented. Inference: it stops an admin from removing the last admin by mistake.

## Advantages
- No privilege gain through registration.

## Disadvantages and Trade-offs
- The first admin must come from the seed.

## Consequences
- Run `npx prisma db seed` on a new database.

## Related Components
- `src/app/api/auth/register/route.ts`, `src/app/api/admin/users/route.ts`, `prisma/seed.mjs`

## References
- [User management](../../modules/user-management.md)
