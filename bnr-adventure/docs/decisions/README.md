# Decision records

This folder keeps the technical decisions of the project and their reasons.

## How to read a record

Each record in [records/](records/) uses the ADR template below. The **Rationale** section separates three kinds of information:

| Label in the record | Meaning |
|---|---|
| "Documented in code comments" or "Documented in ..." | The reason is written in the source or in `PRODUCT.md`. The record quotes it. |
| "Partly documented" | Some reason is written. The rest is not. |
| "Original reasoning not documented" | No written reason exists. |
| "Inference" | The author's conclusion from the code. It is not a confirmed reason. |

Dates are given only when git or a migration name shows them. "Present in the working tree on 2026-12-18" means that the change is not committed.

## All records

| ID | Title | Category | Status | Reason known |
|---|---|---|---|---|
| [ADR-001](records/ADR-001-nextjs-app-router-monolith.md) | One Next.js App Router application | Architecture | Accepted | No |
| [ADR-002](records/ADR-002-dual-data-mode.md) | Two data modes | Architecture | Superseded by ADR-032 | Partly |
| [ADR-003](records/ADR-003-single-rpc-endpoint.md) | One RPC endpoint | Architecture | Accepted | Partly |
| [ADR-004](records/ADR-004-postgresql-with-prisma.md) | PostgreSQL with Prisma | Database | Accepted | No |
| [ADR-005](records/ADR-005-denormalized-snapshot-fields.md) | Copied fields in records | Database | Accepted (inferred) | No |
| [ADR-006](records/ADR-006-string-status-fields.md) | Text columns for statuses and dates | Database | Accepted (inferred) | No |
| [ADR-007](records/ADR-007-jwt-session-cookie-with-jose.md) | Signed JWT session cookie with jose | Security | Accepted | Partly |
| [ADR-008](records/ADR-008-bcrypt-password-hashing.md) | bcrypt password hashing | Security | Accepted | No |
| [ADR-009](records/ADR-009-server-computed-price-and-capacity.md) | Server calculates price and seats | Feature | Accepted | Yes |
| [ADR-010](records/ADR-010-manual-payment-verification.md) | Manual payment verification | Feature | Accepted | Partly |
| [ADR-011](records/ADR-011-booking-status-lifecycle.md) | Booking status lifecycle | Feature | Accepted | Partly |
| [ADR-012](records/ADR-012-paid-bookings-cancelled-through-support.md) | Paid bookings cancelled through support | Feature | Accepted | Yes |
| [ADR-013](records/ADR-013-r2-presigned-direct-upload.md) | R2 presigned direct upload | Technology | Accepted | Partly |
| [ADR-014](records/ADR-014-feature-switches-in-env.md) | Feature switches in env | Architecture | Accepted | Partly |
| [ADR-015](records/ADR-015-resend-http-api-without-sdk.md) | Resend HTTP API, no SDK | Technology | Accepted | Partly |
| [ADR-016](records/ADR-016-hashed-one-time-email-tokens.md) | Hashed one-time email tokens | Security | Accepted | Yes |
| [ADR-017](records/ADR-017-booking-modal-and-merged-admin-pages.md) | Booking modal, merged admin pages | Feature | Accepted | Partly |
| [ADR-018](records/ADR-018-shared-revenue-calculations.md) | Shared revenue calculations | Feature | Accepted | Yes |
| [ADR-019](records/ADR-019-friendly-error-messages.md) | Safe error messages | Security | Accepted | Yes |
| [ADR-020](records/ADR-020-cascade-delete-relations.md) | Cascade delete relations | Database | Partly superseded by ADR-024 | No |
| [ADR-021](records/ADR-021-upload-size-limits.md) | Upload size limits | Feature | Accepted | Partly |
| [ADR-022](records/ADR-022-registration-creates-traveler-only.md) | Registration makes travelers only | Security | Accepted | Partly |
| [ADR-023](records/ADR-023-readable-role-cookie-superseded.md) | Readable role cookie | Security | Superseded by ADR-007 | Partly |
| [ADR-024](records/ADR-024-soft-delete-adventures.md) | Soft delete for adventures | Database | Accepted | Yes |
| [ADR-025](records/ADR-025-admin-configurable-joiner-limit.md) | Admin sets the joiner limit | Feature | Superseded by ADR-028 | Yes |
| [ADR-026](records/ADR-026-private-bucket-for-payment-receipts.md) | Private bucket for payment receipts | Security | Accepted | Yes |
| [ADR-027](records/ADR-027-hosting-vercel-and-neon.md) | Hosting on Vercel and Neon | Technology | Accepted | No |
| [ADR-028](records/ADR-028-joiner-limit-from-trip-seats.md) | Joiner limit from the trip's seats | Feature | Accepted | Yes |
| [ADR-029](records/ADR-029-seats-taken-at-payment.md) | Seats are taken when the booking is paid for | Feature | Accepted | Yes |
| [ADR-030](records/ADR-030-private-review-feedback.md) | Reviews are private feedback for admins | Feature | Accepted | Yes |
| [ADR-031](records/ADR-031-next-16-and-prisma-7.md) | Next.js 16 and Prisma 7, not Prisma 8 | Technology | Accepted | Yes |
| [ADR-032](records/ADR-032-database-only.md) | Database only; browser-storage mode removed | Architecture | Accepted | Yes |
| [ADR-033](records/ADR-033-caching-swr-and-next-data-cache.md) | Caching with SWR and the Next.js data cache, no Redis | Architecture | Accepted | Yes |
| [ADR-034](records/ADR-034-hybrid-pagination-one-pager.md) | Hybrid pagination with one shared pager | Feature | Accepted | Yes |
| [ADR-035](records/ADR-035-server-rendered-public-pages.md) | Server-rendered public pages | Architecture | Accepted | Yes |

## By category

- [Architecture decisions](architecture-decisions.md)
- [Database decisions](database-decisions.md)
- [Technology decisions](technology-decisions.md)
- [Security decisions](security-decisions.md)
- [Feature decisions](feature-decisions.md)

## Decisions that need developer confirmation

Open:

1. Coordinator role: what must coordinators see and do? Deferred by the developer on 2026-12-18. See [KI-04](../debugging/known-issues.md#ki-04).

Answered on 2026-12-18:

| Question | Answer | Record |
|---|---|---|
| Cascade delete or soft delete for adventures? | Soft delete | [ADR-024](records/ADR-024-soft-delete-adventures.md) |
| Joiner limit: 10 or 30? | The admin sets it on each trip ("Seats per departure"), not in Settings | [ADR-028](records/ADR-028-joiner-limit-from-trip-seats.md) (replaces ADR-025) |
| Public bucket for payment receipts? | No. Use a private bucket | [ADR-026](records/ADR-026-private-bucket-for-payment-receipts.md) |
| Must browser-storage mode stay? (answered 2026-12-24) | No. Use the database in every environment | [ADR-032](records/ADR-032-database-only.md) |
| Hosting on Vercel and Neon? | Yes | [ADR-027](records/ADR-027-hosting-vercel-and-neon.md) |

## ADR template

```markdown
# ADR-NNN: [Decision title]

- Date: YYYY-MM-DD or Unknown
- Status: Proposed / Accepted / Rejected / Deprecated / Superseded
- Category: Architecture / Database / Technology / Security / Feature

## Context
What problem or requirement led to this decision?

## Options Considered
What alternatives were available? Write "Not documented" if unknown.

## Decision
What approach was selected?

## Rationale
Why was this approach selected? Write "Original reasoning not documented" if unknown.

## Advantages
- ...

## Disadvantages and Trade-offs
- ...

## Consequences
How does this decision affect the system and future development?

## Related Components
- Modules, source files, database tables, API endpoints

## References
Documents, code, or discussions.
```

## Rules

1. Write a new ADR for each major decision before or with the change.
2. Use the next free number. Do not reuse a number.
3. Do not delete an ADR. Do not rewrite its decision.
4. When a decision changes:
   1. Write a new ADR.
   2. Set the old ADR status to `Superseded by ADR-NNN`.
   3. In the new ADR, write `Supersedes ADR-NNN` and explain why the approach changed.
   4. Add the date when known.
5. Before a major change, read the related ADRs. If the change goes against an ADR, write a new ADR that explains why.
6. Do not invent a reason. If the reason is not known, write "Original reasoning not documented".
7. Add the new ADR to the table in this file and to the category file.
