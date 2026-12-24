# Introduction

## Project name

- Package name: `bnr-adventure` (from `package.json`).
- Brand name: Biyahe Ni Ray (BNR). The name means "Ray's Journey".
- Page title: "Biyahe ni Ray — Mountain, Island & Heritage Adventures" (from `src/app/layout.tsx`).

## Description

BNR Adventure is a web platform for scheduled group adventures in the Philippines.
Travelers find a trip, select a departure date, and book seats for one or more joiners.
Travelers pay by e-wallet or bank transfer outside the platform, then upload proof of payment.
An administrator examines the proof and confirms the booking.

The platform is for one organizer (Ray). It is not a marketplace for many tour operators.
Source: `PRODUCT.md`.

## Main objectives

These objectives come from `PRODUCT.md`:

1. Show the organizer and the community behind the trips, to make trust.
2. Make booking easy on a mobile phone, including the manual payment step.
3. Show seats, dates, inclusions, and price before the traveler commits.
4. Show the booking status at each step after payment.

## Intended users

| User | Role value | Description |
|---|---|---|
| Visitor | (none) | A person who is not logged in. A visitor can see the landing page and adventures. |
| Traveler | `USER` | A person who books trips. Registration always makes this role. |
| Coordinator | `COORDINATOR` | Staff who leads trips. The server gives staff access. The UI has no coordinator pages. See [known issues](../debugging/known-issues.md#ki-04). |
| Administrator | `ADMIN` | Staff who manages all data through the `/admin` pages. |

## Main functions (verified in code)

| Function | Module document |
|---|---|
| Registration, login, logout, password change | [Authentication](../modules/authentication.md) |
| Password reset and email verification (behind a feature switch) | [Authentication](../modules/authentication.md) |
| Profile and role management | [User management](../modules/user-management.md) |
| Adventure list, detail, and admin editor | [Adventure management](../modules/adventure-management.md) |
| Departure dates with seat limits | [Departure schedules](../modules/departure-schedules.md) |
| Booking for 1 or more joiners | [Booking management](../modules/booking-management.md) |
| Manual payment with receipt upload and admin verification | [Payment management](../modules/payment-management.md) |
| Packing checklist, waiver, and check-in | [Trip preparation](../modules/trip-preparation.md) |
| In-app notifications and announcements | [Notifications](../modules/notification-management.md) |
| Video and image upload to Cloudflare R2 | [Media](../modules/media-management.md) |
| Reviews, saved adventures, support tickets | [Community and support](../modules/community-and-support.md) |
| Dashboard, reports, audit logs, platform settings | [Administration](../modules/admin-management.md) |

## Scope

The application does **not** have these functions:

- Online payment through a payment gateway. Payment is manual. **Not yet implemented.**
- A separate destination entity. A destination is only the text field `Adventure.location`. **Not yet implemented.**
- An itinerary or activity plan for each day. **Not yet implemented.**
- Maps or geolocation. The type `Adventure.coordinates` exists in `src/shared/types/index.ts`, but the database has no column for it. **Not yet implemented.**
- Email notifications for bookings. Email is used only for password reset and email verification.
- Automatic tests. See [testing guide](../testing/testing-guide.md).

## System requirements

| Item | Requirement | Source |
|---|---|---|
| Node.js | 20.19 or later | Minimum for Prisma 7 (Next.js 16 needs 20.9). The local computer used for analysis has v26.13.0. |
| npm | Any recent version | `package-lock.json` exists. The local computer has 11.20.0. |
| PostgreSQL | Any version that Prisma 7 supports | Only for database mode. |
| Browser | A browser with `localStorage` and `fetch` | Browser-storage mode keeps data in `localStorage`. |

## Current status

| Item | Value |
|---|---|
| Version in `package.json` | `1.0.0`. The project has no git tags and no release process. **Not documented.** |
| Development stage | Active. The working tree has many changes that are not committed (2026-12-18). |
| Data mode in `.env.example` | `NEXT_PUBLIC_USE_DATABASE=false` (browser-storage mode). |
| Email authentication | Off by default (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`). |
| Hosting | Vercel (application) and Neon (database). Confirmed by the developer on 2026-12-18. [ADR-027](../decisions/records/ADR-027-hosting-vercel-and-neon.md) |

## Related documents

- [System architecture](system-architecture.md)
- [Technology stack](technology-stack.md)
- [Business logic](../workflows/business-logic.md)
