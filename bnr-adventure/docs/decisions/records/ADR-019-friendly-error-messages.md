# ADR-019: Show only safe error messages

- Date: Unknown. Present in the working tree on 2026-12-18.
- Status: Accepted
- Category: Security / Feature

## Context
Raw errors can contain stack traces or database text.

## Options Considered
Not documented.

## Decision
- API routes return short, fixed messages. Prisma errors get a general message.
- Messages thrown on purpose in the data layer are shown.
- Admin pages use `friendlyError(err, fallback)`.
- The real error goes to `console.error`.

## Rationale
Documented in `src/frontend/lib/friendlyError.ts`: "Raw error text (stack traces, database or server messages) is never shown: it confuses admins and can leak internals."

## Advantages
- No leak of internals. Clear messages.

## Disadvantages and Trade-offs
- Debugging needs the server log.
- The media routes do not follow the rule (KI-22).

## Consequences
- Use `console.error` where you catch an error.

## Related Components
- `src/frontend/lib/friendlyError.ts`, `src/app/api/rpc/route.ts`, `src/frontend/components/admin/LoadError.tsx`

## References
- [Error responses](../../api/error-responses.md)
