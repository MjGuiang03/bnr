# ADR-027: Hosting on Vercel and Neon

- Date: Confirmed by the developer on 2026-12-18. The start date is unknown.
- Status: Accepted
- Category: Technology

## Context
The code showed signs of Vercel and Neon, but no document confirmed the hosting. Commit `1a9cab9` is named "Fix Vercel build". `.env.example` has `DIRECT_URL` with `sslmode=require`.

## Options Considered
Not documented.

## Decision
- The application runs on Vercel.
- The PostgreSQL database runs on Neon.

## Rationale
The developer confirmed this on 2026-12-18. Original reasoning not documented.

## Advantages
Not documented.

## Disadvantages and Trade-offs
- Vercel limits a request body to 4.5 MB. This limits inline receipt images (ADR-026).

## Consequences
- Use a Neon branch or a local PostgreSQL database for development. Do not run migrations against production from a development machine.

## Related Components
- `next.config.js`, `prisma/schema.prisma` (`DATABASE_URL`, `DIRECT_URL`)

## References
- [Deployment guide](../../deployment/deployment-guide.md)
- [Technology stack](../../overview/technology-stack.md)
