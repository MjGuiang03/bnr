# ADR-015: Resend HTTP API with `fetch`, no SDK

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Technology

## Context
Password reset and email verification need transactional email.

## Options Considered
Not documented.

## Decision
`src/backend/services/email.ts` posts to `https://api.resend.com/emails` with `fetch`. If the key or sender is missing, it writes the email to the console.

## Rationale
Partly documented. Comment: "Sends transactional email through Resend's HTTP API (https://resend.com). No SDK needed." The reason to choose Resend is not documented.

## Advantages
- No extra package.
- Local tests work without email (console output).

## Disadvantages and Trade-offs
- No retry on failure.

## Consequences
- Email is only for auth. Booking emails do not exist.

## Related Components
- `src/backend/services/email.ts`, auth routes

## References
- [Authentication API](../../api/authentication-api.md)
