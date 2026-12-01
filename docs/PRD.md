# Product Requirements Document — Railway Ticket Booking Platform

- **Status:** Draft for review
- **Owner:** Product
- **Version:** 0.2 (MVP scope revised)
- **Last updated:** 2026-11-29

> This revision locks the MVP to a deliberately simple product: search and book, accounts, payments, and email. Cancellation, refunds, waitlists, seat classes, and per-person ticket caps are out of scope. Anything not stated here is an assumption or an open decision and needs approval before build.

---

## 1. Problem and Objectives

### 1.1 Problem

Booking a train ticket is fragmented: passengers cannot reliably see real seat availability, and operators have no single system that keeps seat inventory, bookings, and payments consistent.

### 1.2 Product

A simple web platform where a passenger searches trips between two stations, picks seats on a trip, pays online, and receives a confirmed ticket by email. Operators manage trains, routes, trips, and fares; admins manage stations, users, and roles.

### 1.3 Objectives

| ID | Objective | Success measure (MVP) |
|----|-----------|-----------------------|
| O1 | Complete a booking end to end | ≥ 95% of bookings that reach payment succeed |
| O2 | Never oversell a seat | Zero confirmed double-bookings for the same trip and seat |
| O3 | Make the price obvious | Fare shown before payment; total equals what is charged |
| O4 | Deliver the ticket | ≥ 98% of confirmed bookings receive a confirmation email within 1 minute |
| O5 | Keep it simple to operate | Split architecture: Next.js frontend (`client/`) and Express.js backend (`server/`), single MongoDB replica set |

### 1.4 Guiding principle

Simple to medium scope. Prefer the smallest design that is correct. Every added concept must earn its place.

---

## 2. Target Users and Roles

Exactly three roles.

| Role | Description | Can do | Cannot do |
|------|-------------|--------|-----------|
| **Passenger** | End user who books travel | Register, sign in, search, book, pay, view own bookings | Manage inventory or other users |
| **Operator** | Railway staff running services | Manage trains, routes, trips, schedules, fares; view bookings on their trips | Manage stations, users, or roles |
| **Admin** | Platform owner | Everything an operator can do, plus manage stations, users, roles, and system config | — |

**Role rules**
- Roles are assigned server-side. A user cannot grant themselves a role.
- Every protected action is authorized on the backend; the UI is not a security boundary.
- A passenger can only see their own bookings. Operators see bookings for trips they manage. Admins see all.
- The first admin is provisioned operationally.

---

## 3. Domain Model (simplified)

| Entity | Definition |
|--------|------------|
| **Station** | A stop with a unique code, name, city, and active flag. |
| **Train** | A service with a unique number, name, and exactly 100 seats. No coaches, no classes. |
| **Route** | An ordered list of stations served by a train, with sequence and scheduled offsets. |
| **Trip** | A train running a route on a date, with departure/arrival times, fare, and 100 bookable seats. |
| **Seat** | A numbered seat (1–100) on a trip. Status is available, held, or booked. |
| **Passenger** | A traveller on a booking: name, age, gender, and assigned seat. |
| **Booking** | A reservation for 1–100 passengers on one trip, identified by a PNR. |
| **Payment** | A transaction for a booking: amount, method, status, gateway reference. |

**Relationships**
- A Train has one Route and 100 Seats per Trip.
- A Trip instantiates a Train's route and seats for one date.
- A Booking belongs to one user and one Trip, and has 1..n Passengers, each with one Seat.
- A Booking has 0..n Payment attempts; exactly one successful payment confirms it.

**Deliberate simplifications**
- No coach, class, quota, or fare tier.
- No cancellation or refund entities.
- No waitlist entity.

---

## 4. Functional Requirements

Priorities: **P0** = MVP required, **P1** = nice to have, **P2** = post-MVP.

### 4.1 Search and discovery

- **FR-1 (P0)** Search trips by origin station, destination station, and travel date.
- **FR-2 (P0)** Return only trips where origin precedes destination on the route, the trip has not departed, and at least one seat is available.
- **FR-3 (P0)** Show departure/arrival times, duration, train number/name, fare, and available seat count.
- **FR-4 (P1)** Sort results by departure time or price.

### 4.2 Accounts

- **FR-5 (P0)** Register with name, email, and password via Better Auth; email must be unique.
- **FR-6 (P0)** Verify email via a time-limited link before the first booking (managed by Better Auth).
- **FR-7 (P0)** Sign in and sign out with Better Auth session tokens stored in secure HTTP-only cookies; sessions expire and can be revoked.
- **FR-8 (P0)** Users have exactly one role: passenger, operator, or admin (enforced via Better Auth custom role / permissions).
- **FR-9 (P1)** Reset password via email token.

### 4.3 Booking

- **FR-10 (P0)** A signed-in, verified passenger can select a trip and choose 1–100 seats.
- **FR-11 (P0)** Seats may be chosen individually or auto-assigned; only available seats are selectable.
- **FR-12 (P0)** Selected seats are held for a configurable window (default 10 minutes).
- **FR-13 (P0)** The passenger provides a name, age, and gender for each seat, plus one contact email and phone per booking.
- **FR-14 (P0)** No per-person ticket limit applies. The only cap is available seats (100 per trip).
- **FR-15 (P0)** The fare is shown before payment and equals seats × trip fare. No taxes, fees, or classes in MVP.
- **FR-16 (P0)** On successful payment, the booking is confirmed, seats become booked, and a PNR is issued.
- **FR-17 (P0)** If payment fails or the hold expires, seats are released and the booking is marked failed or expired.
- **FR-18 (P0)** A passenger can view their own bookings with trip, passengers, seats, amount, and status.
- **FR-19 (P1)** A passenger can view a ticket page by PNR after signing in.

### 4.4 Payments

- **FR-20 (P0)** Online payment via SSLCommerz gateway in BDT (Bangladeshi Taka) using hosted checkout, IPN webhook, and server validation API.
- **FR-21 (P0)** Payment status is authoritative from SSLCommerz; the client cannot mark a booking paid.
- **FR-22 (P0)** Payment handling is idempotent: retries and duplicate IPN/redirect callbacks never double-charge or double-confirm.
- **FR-23 (P0)** Every payment attempt is recorded with amount, status, gateway transaction ID (`tran_id`), validation ID (`val_id`), bank transaction ID, and timestamps.

### 4.5 Email

- **FR-24 (P0)** Send a verification email on registration.
- **FR-25 (P0)** Send a booking confirmation email on successful payment, containing PNR, trip details, passenger/seat list, and amount paid.
- **FR-26 (P0)** Email sending is asynchronous and retried on transient failure; a failed email must not roll back a confirmed booking.
- **FR-27 (P1)** Send a password reset email.

### 4.6 Operator and admin

- **FR-28 (P0)** Operator can create and manage trains and routes.
- **FR-29 (P0)** Operator can create trips for a date, set the fare, and view seat occupancy.
- **FR-30 (P0)** Operator can view bookings on their trips.
- **FR-31 (P0)** Admin can create, update, and deactivate stations.
- **FR-32 (P0)** Admin can view and assign user roles.
- **FR-33 (P1)** Admin can deactivate a user or trip.
- **FR-34 (P1)** Admin can search bookings by PNR or email.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-1 | Correctness | A seat cannot be confirmed for two bookings on the same trip. Enforced at the database level. |
| NFR-2 | Concurrency | Simultaneous requests for the last seat resolve to exactly one success; others get a clear conflict response. |
| NFR-3 | Consistency | No confirmed booking without a captured payment; no confirmed booking without its seats marked booked. |
| NFR-4 | Security | Authentication and server-side authorization on every protected endpoint; inputs validated at the boundary. |
| NFR-5 | Privacy | Collect only the passenger data needed for travel; restrict access; never log sensitive fields. |
| NFR-6 | Secrets | Credentials, gateway keys, and email API keys come from environment config; never committed or sent to the client. |
| NFR-7 | Performance | Search p95 under 1s; booking confirmation under 2s excluding gateway time. |
| NFR-8 | Reliability | 99.5% monthly availability for search and booking. |
| NFR-9 | Email deliverability | Verification and confirmation emails sent from a verified domain; bounces logged. |
| NFR-10 | Accessibility | Core flows meet WCAG 2.1 AA basics: keyboard use, labels, contrast. |
| NFR-11 | Responsiveness | Booking flow usable from 360px width. |
| NFR-12 | Maintainability | TypeScript with clear boundaries; critical business rules covered by tests. |
| NFR-13 | Deployability | Split deployment: Next.js frontend on Vercel (`client/`) and Express.js backend API on Node.js/container runtime (`server/`); configuration via environment variables. |

---

## 6. MVP Scope

### 6.1 In scope

- Guest search by origin, destination, and date.
- Passenger registration, email verification, sign-in, and sign-out via Better Auth (`better-auth`).
- Seat selection (manual or auto) on a trip with 100 seats (segment-based inventory).
- Timed seat holds with automatic release.
- Online payment via SSLCommerz in BDT with idempotent confirmation (hosted checkout, IPN webhook, SSLCommerz validation API).
- PNR issuance and booking history for the passenger.
- Transactional email: verification and booking confirmation.
- Operator management of trains, routes, trips, and fares; occupancy view.
- Admin management of stations and user roles.
- Backend authorization, input validation, audit events.
- Split repository architecture: `client/` (Next.js) and `server/` (Express.js + TypeScript).

### 6.2 Explicit exclusions

- Cancellation and refunds of any kind. Confirmed bookings are final.
- Waitlists, RAC, and upgrades.
- Seat classes, coaches, quotas, and concessions.
- Per-person ticket limits (intentionally none beyond seat availability).
- Multi-leg, connecting, and round trips.
- Dynamic pricing, discounts, promo codes, and loyalty.
- Multiple payment methods or saved cards.
- Notifications beyond transactional email (no SMS, push, or in-app inbox).
- Native mobile apps and offline mode.
- Real-time train tracking and platform information.
- Reporting, exports, and financial reconciliation.

---

## 7. User Stories and Acceptance Criteria

### US-1 — Search trips (Guest)
*As a guest, I want to search trips so I can choose a train.*

- **AC-1.1** Given valid origin, destination, and a future date, when I search, then I see trips where origin precedes destination and seats remain.
- **AC-1.2** Given origin equals destination, then I see a validation message and no results.
- **AC-1.3** Given a past date, then I see a validation message and no results.
- **AC-1.4** Given no matching trips, then I see an empty state, not an error.

### US-2 — Create an account
*As a new user, I want to register and verify my email.*

- **AC-2.1** Given a unique email and valid password, when I register, then an account is created unverified and a verification email is sent.
- **AC-2.2** Given an email already registered, then registration is rejected with a clear message.
- **AC-2.3** Given a valid verification link, then my email is verified and I can book.
- **AC-2.4** Given an expired verification link, then I can request a new one.
- **AC-2.5** Given I am not signed in, then I am redirected to sign in before booking.

### US-3 — Select seats
*As a passenger, I want to pick seats on a trip.*

- **AC-3.1** Given a trip, then I see 100 seats with available/held/booked states and the fare.
- **AC-3.2** Given another user holds a seat, then it is not selectable.
- **AC-3.3** Given I select seats, then they are held for the hold window and a countdown is shown.
- **AC-3.4** Given the hold expires, then seats are released and I must reselect.
- **AC-3.5** Given I select all 100 seats, then the booking is allowed if they are all available.

### US-4 — Enter passenger details
*As a passenger, I want to provide traveller details.*

- **AC-4.1** Given N held seats, then I must provide exactly N passenger records.
- **AC-4.2** Given a missing name, invalid age, or missing contact, then submission is blocked with field-level errors.
- **AC-4.3** Given valid details, then I see the total (seats × fare) before payment.

### US-5 — Pay and confirm
*As a passenger, I want to pay and receive a confirmed ticket.*

- **AC-5.1** Given a successful payment, then the booking is confirmed, seats become booked, a PNR is shown, and a confirmation email is sent.
- **AC-5.2** Given a failed payment, then the booking is not confirmed and seats are released.
- **AC-5.3** Given the gateway sends the same success callback twice, then exactly one confirmation occurs.
- **AC-5.4** Given payment succeeds after the hold expired, then the system follows the defined recovery path and informs the passenger; it never silently confirms.
- **AC-5.5** Given a confirmed booking, then it appears in my bookings with correct trip, passengers, seats, and amount.
- **AC-5.6** Given the confirmation email fails to send, then the booking remains confirmed and the failure is logged and retried.

### US-6 — View my bookings
*As a passenger, I want to see my bookings.*

- **AC-6.1** Given I am signed in, then I see only my bookings.
- **AC-6.2** Given I request another user's booking, then the backend denies access.
- **AC-6.3** Given a booking, then I see confirmed, failed, or expired status.

### US-7 — Manage trips (Operator)
*As an operator, I want to set up trains and trips so passengers can book.*

- **AC-7.1** Given valid train, route, date, times, and fare, then I can create a trip and it becomes searchable.
- **AC-7.2** Given a duplicate train number or station code, then creation is rejected.
- **AC-7.3** Given a trip, then I see occupied and available seat counts.
- **AC-7.4** Given a passenger calls an operator endpoint, then the backend returns forbidden.

### US-8 — Manage users and stations (Admin)
*As an admin, I want to control stations and roles.*

- **AC-8.1** Given valid station data, then I can create it and it appears in search.
- **AC-8.2** Given a user, then I can change their role.
- **AC-8.3** Given an operator calls an admin-only endpoint, then the backend returns forbidden.
- **AC-8.4** Given I deactivate a station, then it is excluded from new routes and searches.

---

## 8. Business Assumptions

1. **Single operator.** One railway operator's inventory; no interlining.
2. **One trip per booking.** A booking covers one trip only.
3. **Fixed inventory.** Every train has exactly 100 seats; every trip exposes those 100 seats.
4. **One class.** All seats are identical and cost the same.
5. **Fare.** Fare is set per trip by the operator; total = seats × fare. No taxes or fees in MVP.
6. **No cancellation or refund.** A confirmed booking is final; the platform offers no cancellation path.
7. **No per-person limit.** A passenger may book any number of seats up to availability.
8. **Hold window.** Default 10 minutes, configurable; a hold is never a guarantee after expiry.
9. **Payment before confirmation.** No booking is confirmed without a captured payment.
10. **Email is transactional.** Verification and booking confirmation only; no marketing.
11. **Identity.** One account per verified email.
12. **Time zone.** Times stored in UTC, displayed in the route's local time zone.
13. **Currency.** One currency per deployment; Bangladeshi Taka (BDT) for Bangladesh Railway.
14. **Admin bootstrap.** The first admin is provisioned operationally.
15. **Deployment.** Split architecture: Next.js frontend in `client/` and Express.js backend API in `server/`, connecting to MongoDB Atlas replica set; configuration via environment variables.

---

## 9. Edge Cases

**Search and inventory**
- Origin after destination on the route → no result with an explicit message.
- Same origin and destination → validation error.
- Trip departing today but already past departure → excluded.
- Trip with all 100 seats booked → shown as unavailable or excluded.
- Deactivated station referenced by an existing route → route remains valid, station is not newly selectable.
- Duplicate station code or train number → rejected at creation.

**Booking and concurrency**
- Two users select the last seat simultaneously → one hold succeeds, the other gets a conflict.
- Hold expires during payment → payment is refused or reconciled; never silently confirmed.
- Same hold submitted from two tabs → idempotent, one booking.
- Passenger count does not match held seats → rejected.
- Seat becomes unavailable between selection and hold → clear reselection prompt.
- User abandons checkout → hold expires and seats return automatically.
- Booking requests more than 100 seats → rejected (inventory cap, not a policy cap).

**Payments**
- Gateway timeout with unknown outcome → booking stays pending and is reconciled before confirmation.
- Duplicate or out-of-order callbacks (IPN or user redirect) → idempotent; authoritative state wins.
- Amount mismatch between booking and SSLCommerz validation API → payment not applied; flagged.
- Payment succeeds but confirmation write fails → retry confirmation or fail the payment; never lose money silently.
- Passenger pays twice for the same booking → second attempt rejected or auto-flagged.

**Email**
- Verification email bounces → address marked undeliverable; user cannot book until resolved.
- Confirmation email fails after payment → booking stays confirmed; retry and log.
- User changes email before verification → old link invalid; new link issued.
- Duplicate confirmation email → acceptable; ticket is idempotent by PNR.

**Access and data**
- Passenger requests another passenger's booking → 403.
- Operator attempts an admin-only action → 403.
- Expired or revoked session → re-authentication required.
- Personal data in logs or error responses → treated as a defect.

---

## 10. Key Decisions (Approved)

| ID | Decision | Why it matters | Decision Outcome |
|----|----------|----------------|------------------|
| D1 | Application stack and architecture | Determines codebase and project structure | **Split architecture:** Next.js (Frontend in `client/`) + Express.js with TypeScript (Backend API in `server/`) |
| D2 | Database and data access | Affects correctness and transaction integrity | **MongoDB Atlas replica set** with native driver / typed repositories for ACID transactions |
| D3 | Payment provider | Shapes checkout, callbacks, and validation | **SSLCommerz** (hosted checkout, IPN webhook, server validation API, currency BDT) |
| D4 | Email provider | Deliverability and setup effort | Transactional API with verified domain (e.g. Resend) |
| D5 | Auth approach | Registration, sessions, verification | **Better Auth** (`better-auth`) with MongoDB adapter, email/password, session cookies, and role support |
| D6 | Seat selection model | UX and effort | Manual seat pick with auto-assign fallback |
| D7 | Seat hold duration | Conversion vs. inventory lock-up | 10 minutes, auto-release |
| D8 | Fare source | Pricing rules | Operator sets one fare per trip |
| D9 | Operator/admin boundary details | Permission granularity | Operator = inventory; Admin = inventory + stations + users |
| D10 | Currency and launch market | Formatting and payment config | **BDT (Bangladeshi Taka)**, Bangladesh market |
| D11 | Whether email verification is mandatory before booking | Friction vs. abuse | Mandatory |
| D12 | Data retention periods | Compliance and cost | Bookings 7 years; personal data minimized |
| D13 | Audit logging depth | Debuggability vs. simplicity | Log booking, payment, role, and inventory changes |
| D14 | Handling a trip that can no longer run | No cancellation flow exists | Forbid deactivation when confirmed bookings exist (MVP) |

---

## 11. Release Criteria for MVP

1. All P0 functional requirements implemented and demoable.
2. No path can confirm two bookings for the same seat (verified by test).
3. Payment retries and duplicate callbacks are idempotent (verified by test).
4. A confirmed booking always produces a PNR and a queued confirmation email (verified by test).
5. Authorization enforced for passenger, operator, and admin boundaries (verified by test).
6. Core flows pass accessibility and mobile-width checks.
7. No secrets in the repository or client bundle.
8. Deploys to Vercel from a clean environment with documented variables.
