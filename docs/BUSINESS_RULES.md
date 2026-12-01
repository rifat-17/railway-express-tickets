# Business Rules — Railway Ticket Booking Platform

- **Status:** Draft for review
- **Derived from:** `docs/PRD.md` v0.2
- **Version:** 0.1
- **Last updated:** 2026-11-29

---

## 1. Purpose and conventions

This document turns the PRD into testable business rules for the MVP: search and book, accounts, payments, and email. There is **no cancellation, no refund, no waitlist, no seat class, and no per-person ticket limit**. Every train has exactly **100 seats**.

Each rule is tagged with its source so nothing is presented as decided when it is not:

| Tag | Meaning |
|-----|---------|
| `[PRD ...]` | Stated in the PRD (requirement, assumption, or edge case). |
| `[DERIVED]` | A direct logical consequence of PRD statements; low risk. |
| `[ASSUMPTION A-xx]` | **Proposed** working rule. Not approved. Listed in §12. |
| `[UNRESOLVED U-xx]` | A gap or ambiguity that must be decided. Listed in §13. |

**Precedence when rules disagree:** approved decision > PRD > this document > assumption. An `[ASSUMPTION]` is never authority for implementation until approved. `[UNRESOLVED]` items block the affected feature.

**Out of scope and therefore not specified here:** cancellation, refunds, waitlists, upgrades, classes, quotas, multi-leg trips, dynamic pricing, and SMS/push notifications.

---

## 2. Authority matrix

| Action | Guest | Passenger | Operator | Admin |
|--------|:-----:|:---------:|:--------:|:-----:|
| Search trips | Yes | Yes | Yes | Yes |
| Register / verify / sign in | Yes | — | — | — |
| Hold seats, book, pay | No | Own account only | No `[UNRESOLVED U-11]` | No `[UNRESOLVED U-11]` |
| View a booking | No | Own only | Bookings on their trips `[UNRESOLVED U-10]` | All |
| Create/edit trains, routes, trips, fares | No | No | Yes | Yes |
| View occupancy | No | No | Yes | Yes |
| Create/edit/deactivate stations | No | No | No `[ASSUMPTION A-20]` | Yes |
| View/assign roles, deactivate users | No | No | No | Yes |
| Cancel/refund a booking | No | No | No | No `[PRD §6.2]` |

Authorization is always enforced on the backend; the UI is not a security boundary `[PRD §2, NFR-4]`.

---

## 3. Train schedules and intermediate stops

### 3.1 Route definition

- **BR-S-01** A route is an ordered list of stations belonging to one train, each with a sequence number and a scheduled offset from the trip's origin departure. `[PRD §3]`
- **BR-S-02** A station may not appear twice in the same route. `[ASSUMPTION A-01]`
- **BR-S-03** Offsets must be strictly increasing along the route. Equal or decreasing offsets are rejected at creation. `[ASSUMPTION A-02]`
- **BR-S-04** Offsets are measured in minutes from departure at the first station and include dwell time at intermediate stops. There is no separate dwell-time field. `[ASSUMPTION A-05]`
- **BR-S-05** Offsets may exceed 24 hours; arrival dates are derived from the service date plus offset. Overnight and multi-day trips are allowed. `[ASSUMPTION A-03]`
- **BR-S-06** A route is immutable once any trip references it. Changes require a new route. `[ASSUMPTION A-04]`
- **BR-S-07** Deactivating a station does not invalidate routes that already contain it; it only prevents new selection. `[PRD §9]`

### 3.2 Trip definition

- **BR-S-08** A trip is one train running one route on one service date, with a departure time, arrival time, and a single fare. `[PRD §3]`
- **BR-S-09** A trip exposes exactly 100 seats numbered 1–100. `[PRD §3, §8.3]`
- **BR-S-10** Train numbers are unique; duplicate train numbers are rejected. `[PRD AC-7.2]`
- **BR-S-11** A trip may not be created with a departure in the past. `[ASSUMPTION A-06]`
- **BR-S-12** Times are stored in UTC and displayed in the route's local time zone. `[PRD §8.12]`
- **BR-S-13** Changing a trip's times or fare after bookings exist is `[UNRESOLVED U-02]`. No rule is assumed.

### 3.3 Search rules

- **BR-S-14** Search requires origin and destination stations and a travel date. `[PRD FR-1]`
- **BR-S-15** A trip matches only if the origin station precedes the destination station in the route sequence. `[PRD FR-2]`
- **BR-S-16** A trip matches only if it has at least one available seat. `[PRD FR-2]`
- **BR-S-17** A trip matches only if it has not departed. Whether "departed" means departure from the route origin or from the passenger's boarding station is `[UNRESOLVED U-01]`.
- **BR-S-18** Results show departure and arrival times at the requested stations, duration, train number/name, fare, and available seat count. `[PRD FR-3]`
- **BR-S-19** Origin equal to destination, or a past date, returns a validation message and no results. `[PRD AC-1.2, AC-1.3]`
- **BR-S-20** A trip with zero available seats is excluded from results rather than shown as bookable. `[PRD FR-2, §9]`

---

## 4. Travel segments and seat availability

### 4.1 Segment definition

- **BR-A-01** A travel segment is the pair (trip, boarding station, alighting station), where boarding precedes alighting on the route. `[DERIVED from FR-2]`
- **BR-A-02** A booking records its boarding and alighting stations. `[ASSUMPTION A-07]`
- **BR-A-03** In the MVP a booked or held seat is unavailable for the **entire trip**, regardless of segment. A seat sold B→C cannot be resold A→B or C→D. `[ASSUMPTION A-07]`
- **BR-A-04** Segment-based reuse of seats is not implemented. `[ASSUMPTION A-07]` If approved later, it changes availability, holds, and booking rules substantially `[UNRESOLVED U-03]`.

### 4.2 Availability

- **BR-A-05** Available seats = 100 − (active holds) − (confirmed bookings) for that trip. `[PRD FR-2, FR-3]`
- **BR-A-06** An active hold is a hold whose expiry time is in the future. Expired holds never reduce availability, even if cleanup has not run. `[PRD FR-12, FR-17; ASSUMPTION A-10]`
- **BR-A-07** Availability is reported at trip level and is the same for every segment of that trip. `[DERIVED from A-03]`
- **BR-A-08** Held seats are not selectable by other passengers. `[PRD FR-11]`
- **BR-A-09** All seats are one class and cost the trip fare. There is no class, quota, or concession. `[PRD §6.2, §8.4]`
- **BR-A-10** A passenger may select between 1 and 100 seats on one trip. `[PRD FR-10, FR-14]`
- **BR-A-11** Each passenger occupies exactly one seat; passenger count must equal seat count. `[PRD FR-13, AC-4.1]`
- **BR-A-12** Auto-assignment, where offered, picks the lowest-numbered available seats. `[ASSUMPTION A-08]`

### 4.3 Consequences to accept explicitly

- Because inventory is whole-trip, a seat freed by a passenger alighting early is **not** resold. This is conservative and cannot cause overselling, but it reduces utilization. `[ASSUMPTION A-07]`
- Availability shown in search is a trip-level count, not a segment-level count. With whole-trip inventory the two agree. `[DERIVED]`
- The PRD's 100-seat cap is a hard inventory limit, not a per-person purchase limit. `[PRD FR-14]`

---

## 5. Temporary seat holds and expiration

### 5.1 Creating a hold

- **BR-H-01** Only a signed-in passenger with a verified email may create a hold. `[PRD FR-6, FR-10]`
- **BR-H-02** A hold covers one or more seats on exactly one trip. A hold cannot span trips. `[PRD §8.2]`
- **BR-H-03** A hold is created only if **all** requested seats are available at that moment. There is no partial hold. `[DERIVED from NFR-2]`
- **BR-H-04** Hold creation is atomic. Concurrent requests for the same seat resolve to exactly one winner; losers receive a conflict response naming the unavailable seats. `[PRD NFR-2, §9]`
- **BR-H-05** A hold is bound to the passenger who created it and cannot be transferred. `[ASSUMPTION A-13]`
- **BR-H-06** The trip fare is locked for the hold's lifetime. `[ASSUMPTION A-12]` This interacts with fare changes in `[UNRESOLVED U-02]`.

### 5.2 Lifetime

- **BR-H-07** Holds expire 10 minutes after creation by default, configurable per deployment. `[PRD FR-12, D7]`
- **BR-H-08** Expiry is fixed from creation and does not slide with activity. `[ASSUMPTION A-09]`
- **BR-H-09** Holds cannot be extended or revived; the passenger must reselect seats. `[ASSUMPTION A-11]`
- **BR-H-10** On expiry, seats become available and the booking becomes `expired` if not confirmed. `[PRD FR-17]`
- **BR-H-11** Expiry is authoritative by timestamp. Cleanup may run lazily or in a scheduled job; correctness must not depend on the cleanup having run. `[ASSUMPTION A-10]`
- **BR-H-12** An abandoned checkout requires no explicit action; the hold simply expires. `[ASSUMPTION A-14]`
- **BR-H-13** Whether a passenger may hold seats on multiple trips at once is `[UNRESOLVED U-04]`. No limit is assumed.

---

## 6. Booking lifecycle

### 6.1 States

```
pending_payment ──payment captured──▶ confirmed
       │
       ├──payment declined / hold expired──▶ failed / expired
       │
       └──hold expired without payment────▶ expired
```

- **BR-B-01** Booking states are `pending_payment`, `confirmed`, `failed`, and `expired`. `[DERIVED from FR-16, FR-17]`
- **BR-B-02** A booking record is created when the hold is created, in `pending_payment`. `[ASSUMPTION A-15]`
- **BR-B-03** `confirmed`, `failed`, and `expired` are terminal. There is no cancellation path. `[PRD §6.2, FR-17]`

### 6.2 Content

- **BR-B-04** A booking has 1–100 passengers, each with full name, age, gender, and one seat. `[PRD FR-13]`
- **BR-B-05** A booking has one contact email and one contact phone. `[PRD FR-13]`
- **BR-B-06** A booking has exactly one trip, one boarding station, and one alighting station. `[PRD §8.2; ASSUMPTION A-07]`
- **BR-B-07** Total amount = number of seats × locked trip fare. No taxes or fees. `[PRD FR-15]`
- **BR-B-08** Duplicate passenger names within a booking are allowed; seats must still be distinct. `[DERIVED]`

### 6.3 Confirmation

- **BR-B-09** A booking is confirmed only on a captured payment. `[PRD FR-16, NFR-3]`
- **BR-B-10** Confirmation is atomic: booking becomes `confirmed`, all seats become `booked`, a PNR is issued, and a confirmation email is queued. `[PRD FR-16, FR-25, NFR-3]`
- **BR-B-11** The PNR is generated server-side, unique, and never reused. Format is `[ASSUMPTION A-16]`. `[PRD FR-16]`
- **BR-B-12** If the confirmation email fails, the booking remains confirmed and the send is retried. `[PRD FR-26, AC-5.6]`
- **BR-B-13** A confirmed booking can be viewed by its owner and by authorized operators/admins. It cannot be changed. `[PRD FR-18, §6.2]`
- **BR-B-14** Correcting passenger details after confirmation (e.g. a name typo) is `[UNRESOLVED U-06]`; no correction path is assumed. `[DERIVED from no-cancellation]`
- **BR-B-15** Booking ownership is fixed at creation; bookings cannot be transferred. `[ASSUMPTION A-17]`
- **BR-B-16** Submitting the same booking/hold twice is idempotent and produces one booking. `[PRD §9, FR-22]`

### 6.4 Limits

- **BR-B-17** There is no per-person ticket limit. A passenger may create multiple bookings and may book all 100 seats on a trip if available. `[PRD FR-14, AC-3.5]`
- **BR-B-18** Requests for more than 100 seats are rejected as an inventory limit. `[PRD §9]`

---

## 7. Payment lifecycle (SSLCommerz)

### 7.1 Authority and gateway integration

- **BR-P-01** Online payments use the **SSLCommerz** hosted payment gateway. `[PRD FR-20]`
- **BR-P-02** Payment state is authoritative from the SSLCommerz Validation API. The client cannot mark a booking paid, nor does the system trust unverified redirect parameters. `[PRD FR-21]`
- **BR-P-03** Every payment attempt records amount, currency (`BDT`), status, gateway transaction ID (`tran_id`), validation ID (`val_id`), bank transaction ID (`bank_tran_id`), payment card/method type, and timestamps. `[PRD FR-23]`
- **BR-P-04** A booking has at most one successful payment; duplicate success callbacks or IPNs are ignored as idempotent no-ops. `[DERIVED from §3, NFR-3]`
- **BR-P-05** SSLCommerz IPN (Instant Payment Notification) and user redirect callbacks are idempotent: replaying a callback does not confirm twice or charge twice. `[PRD FR-22]`
- **BR-P-05a** Every IPN or success redirect must be validated by a backend-to-SSLCommerz call to the validation API (`validationserverAPI.php`) checking `status === "VALID" || status === "VALIDATED"`, `amount`, and `currency` before confirming the booking.

### 7.2 Amount and currency

- **BR-P-06** The charged amount verified via the validation API must equal the booking total. A mismatch is rejected and flagged for fraud review. `[PRD §9]`
- **BR-P-07** No partial payment, split payment, or pay-later exists. `[PRD §6.2]`
- **BR-P-08** Currency is fixed to **BDT (Bangladeshi Taka)**. `[PRD §8.13]`

### 7.3 Outcomes

- **BR-P-09** On a definitive decline or fail callback from SSLCommerz (`fail_url` or failed IPN), the booking becomes `failed` and its seat segments are released. `[PRD FR-17]`
- **BR-P-10** On a timeout, cancellation, or pending gateway status, the booking stays `pending_payment` until reconciled. It is never confirmed on an unknown result. `[PRD §9]`
- **BR-P-11** A success that arrives after the hold expired has no approved recovery path. This is `[UNRESOLVED U-07]` and is a **launch blocker** because the MVP has no refund mechanism. `[PRD AC-5.4]`
- **BR-P-12** Whether a passenger may retry payment within the same hold after a decline is `[UNRESOLVED U-08]`.
- **BR-P-13** If a payment succeeds on SSLCommerz but the booking confirmation transaction fails, the system retries confirmation; it must never silently abandon the transaction. `[PRD §9]`
- **BR-P-14** Duplicate charging and late charging require remediation; operational procedure required before launch. `[PRD §9]`

---

## 8. Email rules

- **BR-E-01** A verification email is sent on registration (triggered via Better Auth email verification plugin/hook). `[PRD FR-24]`
- **BR-E-02** Email must be verified before the first hold or booking. `[PRD FR-6]`
- **BR-E-03** Verification links are single-use and time-limited, managed by Better Auth. `[PRD FR-6]`
- **BR-E-04** A booking confirmation email is sent after a confirmed payment and contains PNR, trip details, passengers and seats, and amount paid. `[PRD FR-25]`
- **BR-E-05** Email sending is asynchronous. A send failure never rolls back a confirmed booking. `[PRD FR-26]`
- **BR-E-06** Failed sends are retried with backoff and then logged for follow-up. `[ASSUMPTION A-18]`
- **BR-E-07** A bounced verification address is marked undeliverable and the account cannot book until resolved. `[PRD §9]`
- **BR-E-08** Duplicate confirmation emails are acceptable; the ticket is idempotent by PNR. `[PRD §9]`
- **BR-E-09** Email is transactional only: verification, confirmation, and (P1) password reset. No marketing. `[PRD §8.10, FR-27]`

---

## 9. Permissions

### 9.1 General

- **BR-R-01** Every user has exactly one role: passenger, operator, or admin. `[PRD FR-8]`
- **BR-R-02** Authentication and role authorization are enforced on every protected endpoint. `[PRD NFR-4]`
- **BR-R-03** Authorization checks include object ownership, not just role. A valid role never grants access to another user's booking. `[PRD §2, AC-6.2]`
- **BR-R-04** No user can assign themselves a role. Role changes are server-side only. `[PRD §2]`
- **BR-R-05** The first admin is provisioned operationally, outside the app. `[PRD §8.14]`
- **BR-R-06** Sessions expire and can be revoked. `[PRD FR-7]`
- **BR-R-07** Role changes take effect on the next request; authorization reads the current role rather than trusting a cached role in the session. `[ASSUMPTION A-19]`
- **BR-R-08** A deactivated user cannot sign in or perform actions. Their existing bookings remain valid and visible to operators/admins. `[ASSUMPTION A-20]`

### 9.2 Passenger

- **BR-R-09** A passenger may search, hold, book, pay, and view only their own bookings. `[PRD §2, FR-18]`
- **BR-R-10** A passenger cannot access inventory or user management. `[PRD §2]`
- **BR-R-11** A guest may search only; any booking action requires sign-in and verification. `[PRD §2, FR-6]`

### 9.3 Operator

- **BR-R-12** An operator may create and manage trains and routes. `[PRD FR-28]`
- **BR-R-13** An operator may create trips, set fares, and view occupancy. `[PRD FR-29]`
- **BR-R-14** An operator may view bookings on their trips. `[PRD FR-30]`
- **BR-R-15** An operator may not manage stations, users, or roles. `[PRD §2]`
- **BR-R-16** Whether "their trips" means all trips (single operator) or an assigned subset is `[UNRESOLVED U-10]`.
- **BR-R-17** Whether an operator may create bookings on behalf of a passenger is `[UNRESOLVED U-11]`.
- **BR-R-18** An operator may not alter or cancel a confirmed booking. `[PRD §6.2]`

### 9.4 Admin

- **BR-R-19** An admin may perform all operator actions. `[PRD §2]`
- **BR-R-20** An admin may create, update, and deactivate stations. `[PRD FR-31]`
- **BR-R-21** An admin may view and assign user roles. `[PRD FR-32]`
- **BR-R-22** An admin may deactivate a user or trip (P1). `[PRD FR-33]`
- **BR-R-23** An admin may search bookings by PNR or email (P1). `[PRD FR-34]`
- **BR-R-24** An admin may not cancel or refund a confirmed booking, because no such capability exists in the MVP. `[PRD §6.2]`

---

## 10. Edge cases

| ID | Situation | Required behavior | Source |
|----|-----------|-------------------|--------|
| E-01 | Origin after destination on route | No match, explicit message | PRD §9 |
| E-02 | Origin equals destination | Validation error | PRD AC-1.2 |
| E-03 | Search date in the past | Validation error | PRD AC-1.3 |
| E-04 | Trip departed today | Excluded; cutoff basis pending U-01 | PRD FR-2 |
| E-05 | All 100 seats booked | Excluded from results | PRD FR-2 |
| E-06 | Duplicate station code or train number | Creation rejected | PRD AC-7.2 |
| E-07 | Deactivated station on an existing route | Route remains valid; station not newly selectable | PRD §9 |
| E-08 | Two users race for the last seat | One wins; other gets conflict with the seat named | PRD NFR-2 |
| E-09 | Hold expires during payment | No silent confirmation; recovery per U-07 | PRD AC-5.4 |
| E-10 | Same hold submitted from two tabs | Idempotent; one booking | PRD §9 |
| E-11 | Passenger count ≠ held seats | Rejected | PRD AC-4.1 |
| E-12 | Seat taken between selection and hold | Reselection prompt, no partial hold | PRD §9 |
| E-13 | User abandons checkout | Hold expires; seats return automatically | PRD §9 |
| E-14 | More than 100 seats requested | Rejected as inventory cap | PRD §9 |
| E-15 | All 100 seats requested at once | Allowed if all available | PRD AC-3.5 |
| E-16 | Gateway timeout, outcome unknown | Stay pending; reconcile; never confirm blind | PRD §9 |
| E-17 | Duplicate success callback | Exactly one confirmation | PRD AC-5.3 |
| E-18 | Charged amount ≠ booking total | Not applied; flagged | PRD §9 |
| E-19 | Payment succeeds, confirmation write fails | Retry confirmation or fail payment; no silent loss | PRD §9 |
| E-20 | Same booking paid twice | Second attempt rejected/flagged; remediation per C-02 | PRD §9 |
| E-21 | Verification email bounces | Address undeliverable; booking blocked | PRD §9 |
| E-22 | Confirmation email fails | Booking stays confirmed; retry and log | PRD AC-5.6 |
| E-23 | Email changed before verification | Old link invalid; new link issued | PRD §9 |
| E-24 | Duplicate confirmation email | Acceptable; idempotent by PNR | PRD §9 |
| E-25 | Passenger opens another's booking | 403 | PRD AC-6.2 |
| E-26 | Operator calls admin-only endpoint | 403 | PRD AC-8.3 |
| E-27 | Session expired or revoked | Re-authenticate | PRD FR-7 |
| E-28 | Personal data in logs/errors | Defect | PRD §9 |
| E-29 | Trip deactivated with confirmed bookings | Unresolved; see C-03 | PRD FR-33 |
| E-30 | Fare changed while a hold is active | Hold keeps locked fare per A-12; U-02 pending | ASSUMPTION A-12 |
| E-31 | Passenger name typo after confirmation | No correction path; U-06 pending | PRD §6.2 |
| E-32 | User books repeatedly and abandons | Seats churn for the hold window; no penalty exists | PRD FR-14 |

---

## 11. Conflicting rules

These are genuine tensions in the PRD or between PRD and MVP constraints. They are **not** resolved here.

### C-01 — Payment failure: release or retry?
- **Rules in tension:** FR-17 says a failed payment releases seats and marks the booking failed. FR-22 requires retries to be idempotent, implying a passenger can retry.
- **Why it matters:** If every decline releases the hold, a retry needs a new hold and may lose the seats. If declines keep the hold, seats stay locked for the remaining window.
- **Needed decision:** Distinguish a definitive decline (release) from a transient error (keep pending and allow retry). Approve one behavior.

### C-02 — No refunds vs. money that must be returned
- **Rules in tension:** §6.2 excludes refunds entirely, but §9 requires handling duplicate charges, late payment, and payment-without-booking.
- **Why it matters:** The product cannot leave a passenger charged with no valid booking. That is a refund in substance even if the product has no refund feature.
- **Needed decision:** An operational or gateway-level reversal procedure, or accept the risk with a documented manual process. This blocks launch.

### C-03 — No cancellation vs. a trip that cannot run
- **Rules in tension:** §6.2 says confirmed bookings are final, but FR-33 lets an admin deactivate a trip and PRD D14 flags trip cancellation as unresolved.
- **Why it matters:** Confirmed passengers on a deactivated trip have no path to remediation, and there is no refund flow.
- **Needed decision:** Either forbid deactivating trips with confirmed bookings, or define trip-level handling (blocked by C-02).

### C-04 — "Trip has not departed" is ambiguous
- **Rules in tension:** FR-2 excludes departed trips. A trip departs the route origin at one time and the passenger's boarding station later.
- **Why it matters:** A passenger boarding at an intermediate stop could be wrongly excluded, or allowed to book after their train left.
- **Needed decision:** Define the cutoff as origin departure or boarding-station departure (U-01).

### C-05 — Hold expiry vs. an in-flight payment
- **Rules in tension:** FR-17 releases seats when the hold expires; AC-5.4 requires a recovery path for a success after expiry.
- **Why it matters:** Releasing the seat while a payment is authorizing can produce a charged passenger with no seat.
- **Needed decision:** Define the in-flight window and the late-success outcome (U-07).

### C-06 — Fare locked at hold vs. operator can change fare
- **Rules in tension:** A-12 locks the fare at hold; FR-29 lets an operator set fares; O3 requires the charge to equal the displayed price.
- **Why it matters:** A fare change mid-hold could produce a mismatch or an inconsistent price.
- **Needed decision:** Confirm fare locking and define what happens to active holds when a fare changes (U-02).

### C-07 — "No per-person limit" vs. inventory fairness
- **Rules in tension:** FR-14 intentionally has no cap, and AC-3.5 allows one booking to take all 100 seats.
- **Why it matters:** One user can lock the whole train for 10 minutes repeatedly. This is a product risk, not a logical contradiction.
- **Needed decision:** Accept as-is for MVP or add a non-policy safeguard (rate limit). Do not add a ticket cap without approval.

### C-08 — Whole-trip occupancy vs. intermediate stops
- **Rules in tension:** Routes support intermediate boarding and alighting, but seats are consumed for the whole trip (A-03).
- **Why it matters:** Seats are not resold after a passenger alights. This is safe but wasteful.
- **Needed decision:** Confirm the simplification is acceptable for MVP (U-03).

### C-09 — "Operator's trips" vs. single-operator model
- **Rules in tension:** §2 says operators see bookings on trips they manage; §8.1 describes a single operator with no interlining.
- **Why it matters:** Without trip ownership, every operator sees every trip.
- **Needed decision:** Confirm all operators share all trips (U-10).

---

## 12. Assumptions requiring approval

Each is a proposed rule, not a decision.

| ID | Assumption | Risk if wrong |
|----|------------|---------------|
| A-01 | A station appears at most once per route | Cyclic routes would break segment logic |
| A-02 | Route offsets strictly increase | Non-monotonic schedules would produce invalid trips |
| A-03 | Offsets may exceed 24h; arrival dates derived | Overnight trips mis-scheduled |
| A-04 | Routes are immutable once used by a trip | Editing would silently change sold trips |
| A-05 | Offsets include dwell time | Schedule display inaccuracies |
| A-06 | Trips cannot be created in the past | Backdated inventory and bookings |
| A-07 | Seat inventory is whole-trip; booking stores boarding/alighting | Major scope and utilization change if segment-based |
| A-08 | Auto-assign picks lowest available numbers | Minor UX difference |
| A-09 | Hold TTL is fixed, not sliding | Conversion vs. lock-up balance |
| A-10 | Expiry is timestamp-authoritative; cleanup may be lazy | Race conditions if implemented as cleanup-only |
| A-11 | Holds cannot be extended or revived | Passenger friction on slow checkout |
| A-12 | Fare is locked at hold creation | Price mismatch if fares change mid-hold |
| A-13 | Holds are bound to the creating user | Hold sharing/abuse |
| A-14 | Abandoned holds need no explicit release | Seats locked for the full TTL |
| A-15 | Booking record exists from hold creation | Data model and idempotency design |
| A-16 | PNR format is server-generated and unique | Collisions or guessable references |
| A-17 | Booking ownership is immutable; no transfers | Support and fraud handling |
| A-18 | Email retries use backoff then log | Deliverability and support load |
| A-19 | Role is re-read per request, not cached in session | Privilege changes delayed or stale |
| A-20 | Operators cannot manage stations/users; deactivated users keep bookings | Permission boundary errors |

---

## 13. Unresolved decisions

| ID | Question | Impact | Lean (not approved) |
|----|----------|--------|---------------------|
| U-01 | Is the booking cutoff origin departure or boarding-station departure? | Search correctness at intermediate stops | Boarding-station departure |
| U-02 | Can a trip's times or fare change after bookings exist? | Price integrity, schedule changes | Fare locked per hold; times immutable once booked |
| U-03 | Is whole-trip seat occupancy acceptable, or is segment reuse required? | Inventory model and utilization | Whole-trip for MVP |
| U-04 | May one user hold seats on multiple trips at once? | Abuse and inventory lock-up | One active hold per user |
| U-05 | Is there an explicit "release hold" action, or expiry only? | UX and inventory recovery | Expiry only |
| U-06 | Can passenger details be corrected after confirmation? | Support load and data accuracy | No correction path |
| U-07 | What happens when payment succeeds after the hold expired? | **Launch blocker**: charged passenger, no seat, no refunds | Reconcile; confirm only if seats still free, otherwise manual reversal |
| U-08 | Can a passenger retry payment within the same hold after a decline? | Checkout success rate and seat retention | Allow retry within the hold window |
| U-09 | How long is an email verification link valid? | Security vs. friction | 24 hours |
| U-10 | Do operators see all trips or only assigned trips? | Permission model and data model | All trips (single operator) |
| U-11 | Can operators or admins book on behalf of a passenger? | Permission scope and audit | No |
| U-12 | What is the PNR format and length? | Usability and guessability | 6–8 alphanumeric characters, unique |
| U-13 | What is the maximum passengers per booking request? | Validation and abuse | 100 (inventory cap only) |
| U-14 | How are no-shows handled? | None in MVP; seats are simply not reused | No action |

---

## 14. Launch blockers

These must be decided before implementation of the affected area:

1. **U-07 / C-05** — late payment success after hold expiry.
2. **C-02** — duplicate or late charge with no refund flow.
3. **C-03 / D14** — trip that can no longer run.
4. **U-01** — boarding cutoff definition.
5. **A-07 / U-03** — confirm whole-trip seat occupancy.
6. **C-01 / U-08** — decline vs. retry behavior.

Everything else can proceed on the tagged assumption, provided the assumption is recorded as such in the implementation notes.

---

## 15. Traceability (key requirements)

| PRD requirement | Business rules |
|-----------------|----------------|
| FR-1 to FR-4 (search) | BR-S-14 to BR-S-20, BR-A-05 to BR-A-07 |
| FR-5 to FR-9 (accounts) | BR-H-01, BR-E-01 to BR-E-03, BR-R-01 to BR-R-08 |
| FR-10 to FR-19 (booking) | BR-A-10 to BR-A-12, BR-H-02 to BR-H-13, BR-B-01 to BR-B-18 |
| FR-20 to FR-23 (payments) | BR-P-01 to BR-P-14 |
| FR-24 to FR-27 (email) | BR-E-01 to BR-E-09 |
| FR-28 to FR-34 (operator/admin) | BR-R-12 to BR-R-24 |
| NFR-1 to NFR-3 (correctness) | BR-A-05, BR-H-04, BR-B-09, BR-P-04 |
| NFR-4 (security) | BR-R-02, BR-R-03, BR-R-04 |
