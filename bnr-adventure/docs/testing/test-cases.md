# Test cases

All test cases are manual. No test case was run for this document. The "Actual result" column is empty and the status is **Not run**. Fill them in when you run the tests.

Preconditions for all cases, unless the case says different: seeded database, the server runs at `http://localhost:3000`.

## Authentication

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | Register a new account | Email not used | 1. Open `/register` (the sign-up panel opens on the landing page). 2. Type a name, a new email, a password with 8+ characters. 3. Submit. | 201. User is logged in. Role is `USER`. | | Not run |
| TC-AUTH-02 | Refuse a short password | | Register with a 7-character password. | 400 `Use at least 8 characters for your password.` | | Not run |
| TC-AUTH-03 | Refuse a used email | TC-AUTH-01 done | Register again with the same email in upper case. | 409 `An account with this email already exists. Log in instead.` | | Not run |
| TC-AUTH-04 | Log in | Account exists | Log in with correct values. | 200. Cookie `bnr-token` is set and `HttpOnly`. | | Not run |
| TC-AUTH-05 | Refuse a wrong password | | Log in with a wrong password. | 401 `Email or password is incorrect.` | | Not run |
| TC-AUTH-06 | Log out | Logged in | Click log out. Open `/my-bookings`. | The login panel opens on `/?auth=login&next=/my-bookings`. | | Not run |
| TC-AUTH-07 | Block admin pages for a user | Logged in as `USER` | Open `/admin`. | Redirect to `/home`. | | Not run |
| TC-AUTH-08 | Block admin pages for a visitor | Logged out | Open `/admin/bookings`. | Redirect to `/?auth=login&next=/admin/bookings`. The login panel opens. | | Not run |
| TC-AUTH-09 | Change password | Logged in | `/settings`, type the current and a new password. | 200. New password works at next login. | | Not run |
| TC-AUTH-10 | Password reset | Email auth on, email set | 1. `/forgot-password`. 2. Open the link. 3. Set a new password. | Login works with the new password. Link fails a second time. | | Not run |

## Public pages

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-PUB-01 | Signed-in user opens the landing page | Logged in as `USER` | Open `/`. | Redirect to `/home` before the page shows. As `ADMIN`: `/admin`. | | Not run |
| TC-PUB-02 | Old login link | Logged out | Open `/login?next=/my-bookings`. Log in. | Redirect to `/?auth=login&next=/my-bookings`. The panel opens. After login, `/my-bookings` opens. | | Not run |
| TC-PUB-03 | Old booking link | | Open `/book/<trip id>`. | Redirect to `/adventures/<trip id>?book=1`. The booking dialog opens. | | Not run |
| TC-PUB-04 | Trips in the first HTML | Production build | View the source of `/`, `/adventures` and a trip page. | Trip titles are in the HTML. The trip page has its own `<title>`, description and `og:image`. | | Not run |
| TC-PUB-05 | Trip change on public pages | Admin | Change a trip's title. Open its page as a visitor. | The new title shows. | | Not run |
| TC-PUB-06 | Closed trip | Trip with `active = false` | Open `/adventures/<id>` as a visitor, then as an admin. | Visitor: "Expedition not found". Admin: the trip details. | | Not run |
| TC-PUB-07 | Unknown trip | | Open `/adventures/does-not-exist`. | The 404 page. | | Not run |
| TC-PUB-08 | Explore pages | More than 12 open trips | Open `/adventures` on a phone and on a computer. Search, then pick a category. | 12 cards a page with the shared pager. A new search or category goes back to page 1. | | Not run |
| TC-PUB-09 | Ended session with its cookie | Change the password on another device (the old cookie stays signed) | Open `/home`. | The login panel opens on `/?auth=login&next=/home`. No redirect loop. | | Not run |

## Bookings

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-BOOK-01 | Book one joiner on a departure | Logged in as `USER`. Batch with seats. | 1. Open an adventure. 2. Book now. 3. Select the departure. 4. Submit. | 201. Redirect to payment page. Booking `pending`, `unpaid`. `bookedSlots` +1. | | Not run |
| TC-BOOK-02 | Price for many joiners | As above | Book 3 joiners. | `Booking.price` = batch price × 3. | | Not run |
| TC-BOOK-03 | Server ignores browser price | As above | Send `POST /api/bookings` with `price: 1`. | `Booking.price` = real price × joiners. | | Not run |
| TC-BOOK-04 | Sold out | Batch with 1 seat left | Book 2 joiners through the API. | 409 `Only 1 slot left on this departure.` | | Not run |
| TC-BOOK-05 | Closed batch | Batch status `cancelled` | Book through the API with its `batchId`. | 409 `That departure is closed.` | | Not run |
| TC-BOOK-06 | Not logged in | Logged out | `POST /api/bookings` | 401 | | Not run |
| TC-BOOK-07 | Cannot read another user's booking | Two users | User B opens `/api/bookings/<A's id>`. | 403 `Not allowed.` | | Not run |
| TC-BOOK-08 | Staff cancel frees seats | Booking on a batch | Admin cancels the booking. | `status = cancelled`. `bookedSlots` goes down by the joiner count. Audit log written. | | Not run |
| TC-BOOK-09 | Owner cannot cancel a paid booking | Booking `verified` | Owner sends `PUT /api/bookings/:id` with `cancelled`. | 403 with the support message. | | Not run |
| TC-BOOK-10 | Too many joiners | Trip with `maxParticipants` = 10 | `POST /api/bookings` with 11 names. | 400 `Book up to 10 joiners at a time.` | | Not run |
| TC-BOOK-11 | Joiner limit follows the trip | Trip with "Seats per departure" = 4 | Open the booking form. | The joiner stepper stops at 4 (or at the seats left, if lower). | | Not run |
| TC-ADV-DEL-01 | Soft delete a trip with bookings | Trip with one booking | Delete the trip in the admin page. | Trip leaves all lists. Booking, receipts and reviews stay. `Adventure.deletedAt` is set. | | Not run |
| TC-RCPT-01 | Receipt in private bucket | `R2_PRIVATE_BUCKET_NAME` set | Upload a receipt on the payment page. | Key starts with `receipts/<userId>/`. Saved `receiptUrl` is `/api/media/private?key=...`. | | Not run |
| TC-RCPT-02 | Other traveler opens a receipt | Second user session | `GET /api/media/private?key=receipts/<first user id>/...` | 403 `Not allowed.` | | Not run |
| TC-RCPT-03 | Outside receipt URL | User session | `POST /api/bookings/:id/payment` with `receiptUrl: "https://example.com/x.jpg"` and no `r2Key`. | 400 `That receipt image is not valid. Upload the receipt again.` | | Not run |

## Payments

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-PAY-01 | Submit a receipt | Booking `unpaid`, R2 set | 1. Open the payment page. 2. Select GCash and deposit. 3. Type a reference. 4. Upload a screenshot. 5. Submit. | 201. Booking `payment_submitted`. Each admin gets a notification. Image is in R2 folder `receipts`. | | Not run |
| TC-PAY-02 | Deposit amount | `depositPercentage = 50` | Open the payment page for a ₱4500 booking. | Deposit shows ₱2250. | | Not run |
| TC-PAY-03 | Missing reference | | Submit with no reference. | Form error. No API call. | | Not run |
| TC-PAY-04 | Verify | TC-PAY-01 done | Admin verifies the receipt on `/admin/bookings?tab=review`. | Receipt `verified`. Booking `confirmed`, `verified`. Traveler notification. Audit log. | | Not run |
| TC-PAY-05 | Reject | Receipt `submitted` | Admin rejects with a reason. | Receipt `rejected` with the reason. Booking `rejected`. Traveler notification links to the payment page. | | Not run |
| TC-PAY-06 | Already paid | Booking `verified` | Submit another receipt by API. | 409 `This booking is already paid.` | | Not run |
| TC-PAY-07 | Fallback without R2 | R2 not set | Submit a receipt. | Receipt saved with a `data:` URL. | | Not run |

## Trip preparation

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-PREP-01 | Save a waiver | Own booking | Fill the waiver tab. Submit. | 201. `waiverSigned = true`. | | Not run |
| TC-PREP-02 | Waiver required fields | | Submit with no phone. | 400 with the required fields message. | | Not run |
| TC-PREP-03 | Check-in | Admin | `/admin/coordinators`, check in a joiner. | `checkedIn = true`. Audit log `Checked in joiner`. | | Not run |

## Administration

| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-ADM-01 | Make an adventure with dates | Admin | Create an adventure with 2 dates. | Adventure saved. 2 batches with seats = `maxParticipants`. Audit logs. | | Not run |
| TC-ADM-02 | Hide an adventure | Admin | Set `active = false`. Open the list as a user. | Adventure not shown to the user. Shown to the admin. | | Not run |
| TC-ADM-03 | Change a role | Admin, another user | Change the user to `COORDINATOR`. | Role changed. Audit log `Changed user role`. | | Not run |
| TC-ADM-04 | Cannot change own role | Admin | Change own role. | 403 `You cannot change your own role.` | | Not run |
| TC-ADM-05 | Settings change | Admin | Change the GCash number. Save. | Payment page shows the new number. Audit log `Updated Platform Configuration`. | | Not run |
| TC-ADM-06 | Announcement | Admin | Publish an announcement for `all`. | A user sees a notification of type `advisory`. | | Not run |
| TC-ADM-07 | Upload limit | Admin, R2 set | Upload a video larger than 100 MB. | Message about the limit. No upload. | | Not run |

## Access control (RPC)

| ID | Description | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|
| TC-RPC-01 | Unknown function | `{"fn":"constructor"}` | 404 `Unknown action.` | | Not run |
| TC-RPC-02 | User calls a staff function | `USER` session, `getAllBookings` | 403 `Staff access required.` | | Not run |
| TC-RPC-03 | Coordinator calls an admin function | `COORDINATOR` session, `deleteAdventure` | 403 `Administrator access required.` | | Not run |
| TC-RPC-04 | Visitor calls a user function | No session, `getAllNotifications` | 401 `Log in to continue.` | | Not run |
| TC-RPC-05 | Inactive adventure hidden | No session, `getAdventureById` of an inactive adventure | `result: null` | | Not run |

## Known issue checks

| ID | Description | Steps | Expected result if the issue exists | Actual | Status |
|---|---|---|---|---|---|
| TC-KI-25 | Review saved two times (fixed) | Submit one review. Count rows for the booking. | 1 row | | Not run |
| TC-KI-02 | Broadcast read state (fixed) | Mark an announcement read. Reload. | Stays read | Stays read (local database, 2026-12-19) | Passed |
