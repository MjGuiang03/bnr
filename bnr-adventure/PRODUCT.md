# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Travelers (role `USER`)**: people in the Philippines who join Ray's scheduled group trips (mountain, island, heritage). They book seats for themselves and other joiners, pay outside the platform, and come back to check status and prepare for the trip. They use the site on phones and on desktop about equally (confirmed 2026-12-24).
- **Administrator (role `ADMIN`)**: staff who manage adventures, departures, payments, joiners and settings through `/admin`.
- **Coordinator (role `COORDINATOR`)**: staff who lead trips. The server knows the role; the UI has no coordinator pages yet.

## Product Purpose

Biyahe ni Ray (BNR, "Ray's Journey") lets travelers find a scheduled group adventure, pick a departure date, book seats, pay by e-wallet or bank transfer, upload proof of payment, and follow the booking until the trip. Success: a traveler always knows where their booking stands and what they still need to do before the trip.

## Positioning

One organizer (Ray) and the community behind his trips. It is not a marketplace for many tour operators.

## Operating Context

- Payment is manual: GCash, Maya, BDO, BPI or bank transfer outside the platform, then a receipt upload that an admin verifies (unpaid, payment submitted, verified, rejected).
- Before a trip the traveler pays the deposit, signs a safety waiver, works through a packing checklist and reads assembly / jump-off information (`/bookings/:id/prep`). On trip day staff check joiners in.
- Trip dates are calendar days in Philippine time (Asia/Manila).
- Completed trips can get a review, called a **Summit Logbook** entry.

## Capabilities and Constraints

- Next.js 14 App Router, TypeScript, Tailwind. Two data modes: browser storage (`localStorage`) and PostgreSQL via Prisma (`NEXT_PUBLIC_USE_DATABASE`).
- Phones (≤768px) get an app-style shell: top bar, bottom tab bar, 44px touch targets (`globals.css`).
- Not built: online payment gateway, per-day itinerary, maps, email booking notifications, automatic tests.

## Brand Commitments

- Name: Biyahe ni Ray / BNR. Page title "Biyahe ni Ray — Mountain, Island & Heritage Adventures".
- Terms to keep: "Summit Logbook" for reviews, "joiners" for participants, "trail" / "trip" / "adventure".
- Currency shown as Philippine peso (₱).

## Evidence on Hand

- Adventure cover photos come from admin-entered `Adventure.imageUrl` (fallback Unsplash photo in `CardCover.tsx`).
- No testimonials, ratings totals, or press to quote beyond real Summit Logbook entries. Do not invent any.

## Product Principles

1. Status is never ambiguous: every booking shows one current state and the next thing to do.
2. The manual payment step is a first-class part of the flow, not an error state.
3. Mobile and desktop are equal; neither is a squeezed version of the other.
4. Trust comes from the organizer and real community content, not marketing claims.

## Accessibility & Inclusion

No formal standard recorded. Existing code keeps 44px touch targets on phones and labels form fields.
