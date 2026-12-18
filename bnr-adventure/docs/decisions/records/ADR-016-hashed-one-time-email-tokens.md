# ADR-016: One-time email tokens stored as SHA-256 hashes

- Date: Migration `20261216133849_email_auth_tokens` (2026-12-16).
- Status: Accepted
- Category: Security

## Context
Reset and verification links contain a secret token.

## Options Considered
Not documented.

## Decision
- Raw token: 32 random bytes, base64url, only in the email.
- Database: SHA-256 hash, type, expiry (24 hours verify, 1 hour reset), `usedAt`.
- A new token cancels older unused tokens of the same type.
- A conditional update claims the token one time.
- `forgot-password` gives the same answer for every email.

## Rationale
Documented in code comments:
- `prisma/schema.prisma`: "Only the SHA-256 hash is stored."
- `src/backend/auth/tokens.ts`: "One live link per purpose: older unused links stop working."
- `src/app/api/auth/forgot-password/route.ts`: "Always answers the same way, so it cannot be used to find out which emails have accounts."

## Advantages
- A database leak does not give working links.
- No account discovery through the reset form.

## Disadvantages and Trade-offs
- No rate limit (KI-19).

## Consequences
- Old tokens stay in the table. No clean-up job exists.

## Related Components
- `src/backend/auth/tokens.ts`, table `AuthToken`

## References
- [Authentication module](../../modules/authentication.md)
