---
version: 1
slug: "src-app-member-my-bookings-page-tsx"
primary_target: "src/app/(member)/my-bookings/page.tsx"
related_targets: []
---

# My bookings (/my-bookings)

Scope: redesign layout and hierarchy of the traveler's bookings page. Keep the app's incumbent visual system (forest / mist / clay, Schibsted Grotesk display + Figtree UI, existing components). Mode: Operate. Phone and desktop equal.

Job: open the page and see, for every upcoming booking, its step (Trip details, Payment, Verification) and the one thing to do next; open a row for its next steps and trip facts; then check past and cancelled trips.

Must keep: payment modal with the booking stepper (PaymentForm), waiver / prep links, Summit Logbook review flow and dialogs, status logic, seat wording from ADR-029 (seats go to joiners who pay first), Manila-time dates.

## Direction contract

- THESIS: A worklist, not a gallery: each booking is one row that says where it stands and what to do next. Refuses the category default of a banner hero plus tabs over identical cards.
- OWN-WORLD: Incumbent BNR system: mist ground, white panels with forest/10 hairlines, forest primary pills, clay for "needs you", rose for "can't go ahead", emerald for done. Display face only on trip titles and the date.
- STORY: Title row with Upcoming / Past / Cancelled tabs (with counts) and one finding line under the title (what still needs payment, what is in review, what no longer has seats). Each upcoming row: date tile, title, joiners · price · countdown, the three-step stepper with its status, and one action. A row opens in place to show Next steps (payment, verification, safety waiver, packing & assembly) and the trip facts. Past rows carry their Summit Logbook entry or a "Write logbook" action; cancelled rows offer "Book this trip again".
- FIRST VIEWPORT: Title row and tabs, the finding line, then the upcoming rows with the nearest trip open.
- FORM: Inline list: one list of rows, details below the active row, one action per row. Shipped from the design-taste-frontend "inline" direction on 2026-12-24; it replaced the earlier next-trip panel design.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
