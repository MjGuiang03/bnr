# ADR-010: Manual payment with receipt upload and admin verification

- Date: Unknown.
- Status: Accepted
- Category: Feature

## Context
Travelers in the Philippines pay with e-wallets (GCash, Maya) or bank transfer (BDO, BPI).

## Options Considered
Not documented. No payment gateway code exists.

## Decision
The traveler pays outside the platform, then uploads a receipt image and the reference number. An admin verifies or rejects the receipt. Account details and the deposit percentage are in `SystemConfig`.

## Rationale
Partly documented. `PRODUCT.md`: "Payment is via GCash or bank transfer, with proof uploaded and verified manually by admins." The reason to not use a gateway is not documented.

## Advantages
- No gateway fees or contracts.
- Matches how the users pay today (per `PRODUCT.md`).

## Disadvantages and Trade-offs
- An admin must check each receipt by hand.
- The server does not check the amount (KI-13).
- Confirmation is not immediate.

## Consequences
- Booking stays `pending` until verification.
- Receipt images are stored in R2 (or as data URLs, KI-08).

## Related Components
- [Payment module](../../modules/payment-management.md), tables `PaymentReceipt`, `SystemConfig`

## References
- `PRODUCT.md`
