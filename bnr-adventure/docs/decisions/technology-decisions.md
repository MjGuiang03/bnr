# Technology decisions

| ADR | Decision | Status |
|---|---|---|
| [ADR-001](records/ADR-001-nextjs-app-router-monolith.md) | Next.js 14, React 18, TypeScript | Accepted |
| [ADR-004](records/ADR-004-postgresql-with-prisma.md) | PostgreSQL, Prisma 6 | Accepted |
| [ADR-031](records/ADR-031-next-16-and-prisma-7.md) | Upgrade to Next.js 16 and Prisma 7 | Accepted |
| [ADR-007](records/ADR-007-jwt-session-cookie-with-jose.md) | `jose` for JWT (replaced `jsonwebtoken`) | Accepted |
| [ADR-008](records/ADR-008-bcrypt-password-hashing.md) | `bcryptjs` | Accepted |
| [ADR-013](records/ADR-013-r2-presigned-direct-upload.md) | Cloudflare R2 through the AWS S3 SDK | Accepted |
| [ADR-015](records/ADR-015-resend-http-api-without-sdk.md) | Resend through `fetch` | Accepted |
| [ADR-027](records/ADR-027-hosting-vercel-and-neon.md) | Hosting on Vercel, database on Neon | Accepted |

## Technology choices with no record

| Technology | Note |
|---|---|
| Tailwind CSS 3 with a custom palette | Reason not documented. `PRODUCT.md` lists it as a constraint. |
| `lucide-react` icons | Reason not documented |
| Schibsted Grotesk and Figtree fonts | Comments in `src/app/layout.tsx` give the design reason: display font "sturdy grotesk with some character", body font "friendly and legible at small sizes on phones" |
| npm | `package-lock.json` exists |

## Packages that are declared but not used

`jsonwebtoken`, `react-hook-form`, `zod`, `@hookform/resolvers`. No decision record exists for adding or keeping them. See [KI-09](../debugging/known-issues.md#ki-09).

See [technology stack](../overview/technology-stack.md).
