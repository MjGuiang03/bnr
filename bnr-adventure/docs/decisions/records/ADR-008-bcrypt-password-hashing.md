# ADR-008: bcrypt password hashing with cost 10

- Date: Unknown. `bcryptjs` with cost 10 is in the first commit `e707105` (2026-11-28).
- Status: Accepted
- Category: Security

## Context
User passwords must not be stored in plain text.

## Options Considered
Not documented.

## Decision
Hash with `bcryptjs`, cost 10 (`hashPassword` in `src/backend/auth/password.ts`). The seed uses the same cost.

## Rationale
Original reasoning not documented.

## Advantages
- Pure JavaScript. No native build step.
- Salted, slow hash.

## Disadvantages and Trade-offs
- Cost 10 is a common default. A higher cost is stronger and slower.
- The login route also accepts plain-text values for old demo data (KI-20).

## Consequences
- Passwords cannot be recovered. Only reset.

## Related Components
- `src/backend/auth/password.ts`, `src/app/api/auth/login/route.ts`, `prisma/seed.mjs`

## References
- [Authentication module](../../modules/authentication.md)
