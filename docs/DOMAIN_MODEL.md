# Domain Model — Railway Ticket Booking Platform

- **Status:** Draft for review
- **Sources:** `docs/PRD.md` v0.2, `docs/BUSINESS_RULES.md` v0.1
- **Version:** 0.1
- **Last updated:** 2026-11-29
- **Diagram:** [`docs/diagrams/domain-model.mmd`](diagrams/domain-model.mmd)

---

## 1. Purpose and conventions

This document defines the entities, responsibilities, relationships, invariants, and lifecycles of the MVP domain: search and book, accounts, payments, and email. There is no cancellation, refund, waitlist, seat class, or per-person ticket limit. Every train has 100 seats.

Tags follow the business rules document:

| Tag | Meaning |
|-----|---------|
| `[PRD ...]` | Stated in the PRD. |
| `[BR ...]` | Stated in the business rules. |
| `[DERIVED]` | Direct consequence of the above. |
| `[ASSUMPTION DM-xx]` | Proposed modeling choice; listed in §11. |
| `[UNRESOLVED DM-xx]` | Must be decided; listed in §11. |

**Modeling stance:** simple to medium. Prefer a small number of explicit entities and enforce correctness with database constraints and transaction boundaries, not with extra layers.

---

## 2. The core distinction: physical vs. scheduled

The most important modeling decision is separating what exists physically from what runs on a date.

| Concept | What it is | Exists for | Changes when | Example |
|---------|------------|------------|--------------|---------|
| **Train** | The physical/service asset: a numbered train with a fixed layout of 100 seats. | Long-lived | Rarely (renamed, retired) | Train 701 "Subarna Express" |
| **Route** | An ordered path template served by one train: the stations and their scheduled offsets. | Long-lived, versioned | Replaced by a new version, never edited in place once used | Dhaka → Cumilla → Chattogram |
| **RouteStop** | One station's position on a route: sequence number and offset from origin departure. | Same as its route | Only with a new route version | Cumilla at sequence 2, +90 min |
| **Trip** | One scheduled run of a route on one service date, with a departure time, fare, and 100 bookable seats. | One service date | Its status advances; it is never reused for another date | Train 701 on 2026-12-01 at 07:00 |

Consequences:

- A **train is not a trip**. The train is the asset; the trip is the dated instance passengers book.
- A **route is not a trip**. The route is the reusable path template; the trip applies it to a date and a fare.
- A **route stop is not a station**. The station is a place; the route stop is that place's position and timing on one route.
- A **trip is not a route**. Two trips can share a route on different dates with different fares.
- A **seat is not a physical chair**. Seats are numbered 1–100 per train, but availability is tracked per trip, because the same physical seat is bookable on every trip the train runs. `[BR A-03]`

The ER diagram in `docs/diagrams/domain-model.mmd` reflects this separation: `TRAIN → ROUTE → ROUTE_STOP` and `TRAIN → ROUTE → TRIP`. A trip reaches its train through its route; `train_id` is not duplicated on the trip `[UNRESOLVED DM-03]`.

---

## 3. Bounded contexts and aggregates

| Context | Aggregate root | Members | Responsibility |
|---------|----------------|---------|----------------|
| **Identity & access** | User | User, Session, Account, Verification | Managed by Better Auth (`better-auth`). Identity, role, sessions, email verification tokens. |
| **Inventory** | Trip | Station, Train, Route, RouteStop, Trip, Seat | What can be sold, when, and which seats remain. |
| **Booking** | Booking | Booking, Passenger, Seat (allocation) | Reserving seats for travellers and issuing a PNR. |
| **Payments** | Payment | Payment | Recording SSLCommerz gateway attempts, transaction verification, and authoritative outcomes. |
| **Notifications** | EmailDelivery | EmailDelivery | Asynchronous, retryable transactional email. |
| **Audit** | AuditEvent | AuditEvent | Who changed what, when. |

`Seat` is owned by the Inventory context but is allocated by the Booking context. The allocation fields on `Seat` are the only cross-context write; it is deliberate and guarded by constraints.

---

## 4. Entities

### 4.1 User (Better Auth)

**Responsibility:** the authenticated identity and its single role, backed by Better Auth.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key (`ObjectId` or string identifier). |
| `email` | Unique, normalized. One account per verified email. `[PRD §8.11]` |
| `name` | Display name. |
| `role` | `passenger`, `operator`, or `admin`. Exactly one. `[PRD FR-8]` |
| `emailVerified` | Boolean flag. Verification is required before booking. `[PRD FR-6]` |
| `image` | Optional avatar image URL. |
| `createdAt`, `updatedAt` | Timestamps. |

**Not responsible for:** passenger traveller details (those belong to `Passenger`), passwords (stored in `Account`), or booking state.

### 4.2 Session, Account & Verification (Better Auth)

**Responsibility:** authentication credentials, active sessions, and single-use verification tokens managed by Better Auth.

- **Session**:
  - `id`: Primary key.
  - `userId`: Reference to User.
  - `token`: Unique session token hash.
  - `expiresAt`: Absolute expiry timestamp.
  - `ipAddress`, `userAgent`: Client metadata.
  - `createdAt`, `updatedAt`: Timestamps.
- **Account**:
  - `id`: Primary key.
  - `userId`: Reference to User.
  - `accountId`: Credential identifier (e.g. email).
  - `providerId`: `"credential"` for email/password.
  - `password`: Hashed password (never plaintext, never logged).
  - `createdAt`, `updatedAt`: Timestamps.
- **Verification**:
  - `id`: Primary key.
  - `identifier`: Verification target (e.g., email address).
  - `value`: Token string/hash for email verification or password reset.
  - `expiresAt`: Expiration timestamp.
  - `createdAt`, `updatedAt`: Timestamps.

### 4.3 Station

**Responsibility:** a bookable place in the network.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `code` | Unique, human-facing station code. `[PRD §9]` |
| `name`, `city` | Display. |
| `active` | Deactivated stations are excluded from new routes and searches. `[PRD FR-31, AC-8.4]` |

**Not responsible for:** schedule or timing. Timing lives on `RouteStop`.

### 4.4 Train

**Responsibility:** the physical/service asset and its fixed capacity.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `number` | Unique. `[PRD AC-7.2]` |
| `name` | Display. |
| `seat_capacity` | Exactly 100 in the MVP. `[PRD §8.3]` |
| `status` | `active` or `inactive`. `[ASSUMPTION DM-02]` |

**Not responsible for:** dates, fares, or seat availability. Those belong to `Trip` and `Seat`.

### 4.5 Route

**Responsibility:** the ordered path template for one train.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `train_id` | The train this route belongs to. `[PRD §3]` |
| `version` | Increments when the path changes. `[BR A-04]` |
| `status` | `active` or `superseded`. `[UNRESOLVED DM-04]` |
| `created_at` | Audit. |

**Rules**
- A route is immutable once a trip references it; changes create a new version. `[BR A-04]`
- A train has at most one **active** route at a time; historical versions remain readable. `[BR A-04]`
- A route belongs to exactly one train in the MVP; sharing routes across trains is `[UNRESOLVED DM-18]`.
- This means `Train 1—* Route`, which refines the PRD's "a train has one route" to "one current route" `[UNRESOLVED DM-04]`.

### 4.6 RouteStop

**Responsibility:** one station's position and timing on a route.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `route_id` | Parent route. |
| `station_id` | The station served. |
| `sequence` | Strictly increasing position, starting at 1. Unique per route. `[BR S-01, S-03]` |
| `offset_minutes` | Minutes from departure at the first stop, including dwell. Strictly increasing. `[BR S-03, S-04]` |

**Rules**
- The same station may not appear twice on one route. `[BR A-01]`
- The first stop has offset 0 by convention. `[DERIVED]`
- A route needs at least two stops to be bookable. `[DERIVED]`

**Not responsible for:** actual clock times. Those are derived per trip from the service date and departure time.

### 4.7 Trip

**Responsibility:** the dated, bookable run of a route.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `route_id` | The route being run. The train is reached through it. |
| `service_date` | The date the trip starts. |
| `departure_at` | Departure from the route's first stop, stored in UTC. `[PRD §8.12]` |
| `arrival_at` | Arrival at the route's last stop, derived from offsets. `[BR S-05]` |
| `fare_amount` | One fare for all seats. `[PRD §8.5]` |
| `currency` | One currency per deployment. `[PRD §8.13]` |
| `status` | `scheduled`, `departed`, `completed`, or `deactivated`. `[UNRESOLVED DM-05]` |

**Rules**
- A trip exposes exactly 100 seats numbered 1–100. `[PRD §8.3]`
- A trip cannot be created with a departure in the past. `[BR A-06]`
- Times and fare changes after bookings exist are `[UNRESOLVED DM-06]` (business rules U-02).
- Trip status may be derived from time rather than stored `[UNRESOLVED DM-05]`.

### 4.8 Seat

**Responsibility:** the bookable seat position on one trip and its current allocation.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `trip_id` | The trip this seat belongs to. |
| `number` | 1–100. Unique per trip. `[PRD §3, §8.3]` |
| `status` | `available`, `held`, or `booked`. `[PRD §3]` |
| `booking_id` | Null unless held or booked. |
| `passenger_id` | Null until a passenger is assigned; set at confirmation. |
| `hold_expires_at` | Set while `held`; null otherwise. `[BR H-07]` |

**Rules**
- `(trip_id, number)` is unique. `[PRD §3, NFR-1]`
- A seat is unavailable for the whole trip regardless of segment. `[BR A-03]`
- `booked` is terminal; there is no cancellation path. `[PRD §6.2]`
- A held seat whose `hold_expires_at` has passed is treated as available even if cleanup has not run. `[BR H-11]`
- The physical seat identity is (train, number); the row is materialized per trip because availability is per trip. `[ASSUMPTION DM-09]`

### 4.9 Booking

**Responsibility:** the reservation aggregate: one user, one trip, one segment, one or more passengers, one price, one PNR.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `pnr` | Unique, server-generated, immutable. `[BR B-11]` |
| `user_id` | Owner. `[BR B-15]` |
| `trip_id` | The trip booked. |
| `boarding_station_id` | Where the passenger boards. `[BR A-02]` |
| `alighting_station_id` | Where the passenger alights. `[BR A-02]` |
| `status` | `pending_payment`, `confirmed`, `failed`, or `expired`. `[BR B-01]` |
| `total_amount` | `seats × trip.fare_amount`, locked at hold creation. `[PRD FR-15, BR H-06]` |
| `currency` | Mirrors the trip currency. |
| `contact_email`, `contact_phone` | Booking-level contact. `[PRD FR-13]` |
| `hold_expires_at` | Deadline while `pending_payment`. `[BR H-07]` |
| `confirmed_at` | Set on confirmation. |
| `created_at` | Audit. |

**Rules**
- Created at hold time in `pending_payment`; passenger details may be incomplete until checkout. `[BR B-02]`
- Total is locked at hold creation and must equal what is charged. `[BR H-06, P-06]`
- `confirmed` requires a captured payment. `[BR B-09]`
- `confirmed` is terminal; no cancellation, refund, or transfer. `[PRD §6.2, BR B-03]`
- Ownership is immutable. `[BR B-15]`

### 4.10 Passenger

**Responsibility:** one traveller on a booking.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `booking_id` | Parent booking. |
| `name`, `age`, `gender` | Required for travel. `[PRD FR-13]` |

**Rules**
- Passenger count must equal the number of seats held by the booking. `[BR A-11]`
- One passenger occupies at most one seat, and a booked seat has exactly one passenger. `[DERIVED]`
- Passenger details cannot be corrected after confirmation. `[UNRESOLVED DM-10]` (business rules U-06)

### 4.11 Payment (SSLCommerz)

**Responsibility:** one SSLCommerz gateway attempt, transaction verification, and authoritative outcome.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key (`ObjectId`). |
| `booking_id` | The booking being paid for. |
| `amount` | Must match the booking total. `[BR P-06]` |
| `currency` | Fixed to `BDT`. `[BR P-08]` |
| `status` | `initiated`, `pending`, `succeeded`, or `failed`. `[BR P-09, P-10]` |
| `tran_id` | Internal unique transaction ID sent to SSLCommerz. |
| `val_id` | SSLCommerz validation ID received upon payment completion. |
| `bank_tran_id` | Bank transaction reference returned by SSLCommerz. |
| `card_type` | Payment channel (e.g., `BKASH-BKash`, `NAGAD-Nagad`, `VISA-Dutch Bangla Bank`). |
| `card_brand` | Card brand or mobile banking provider. |
| `created_at`, `updated_at` | Audit timestamps. |

**Rules**
- At most one `succeeded` payment per booking. `[BR P-04]`
- Duplicate or replayed IPN/callbacks do not create a second success. `[BR P-05]`
- The client cannot set status; status is verified against SSLCommerz Validation API. `[BR P-02, BR-P-05a]`
- An unknown gateway outcome is represented as `pending`, not as success. `[BR P-10]`
- Sensitive payment details (customer card numbers, PINs) are handled entirely on SSLCommerz hosted checkout and never touch the platform.

### 4.12 EmailDelivery

**Responsibility:** a durable record of a transactional email to send, retry, and observe.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `user_id` | Recipient account. |
| `booking_id` | Nullable; set for booking confirmation. |
| `kind` | `email_verification`, `booking_confirmation`, or `password_reset`. `[PRD FR-24, FR-25, FR-27]` |
| `recipient` | Email address at send time. |
| `status` | `queued`, `sending`, `sent`, or `failed`. `[ASSUMPTION DM-12]` |
| `attempts`, `last_error` | Retry bookkeeping. `[BR E-06]` |
| `created_at`, `sent_at` | Audit. |

**Rules**
- Writing this row is part of the confirmation transaction; sending happens afterwards. `[BR B-10, E-05]`
- A failed send never rolls back a confirmed booking. `[BR E-05]`
- Duplicate sends are acceptable; the ticket is idempotent by PNR. `[BR E-08]`

### 4.13 AuditEvent

**Responsibility:** an append-only record of significant state changes.

| Attribute | Notes |
|-----------|-------|
| `id` | Primary key. |
| `actor_user_id` | Who acted; nullable for system actions. |
| `action` | e.g. `booking.confirmed`, `role.changed`, `trip.created`. |
| `entity_type`, `entity_id` | What changed. |
| `created_at` | When. |

Scope is `[UNRESOLVED DM-13]` (PRD D13). No personal data beyond identifiers is stored.

---

## 5. Relationships

| Relationship | Cardinality | Rule |
|--------------|-------------|------|
| User → Booking | 1 : 0..* | A user owns their bookings; a booking has exactly one owner. `[BR B-15]` |
| User → AuthToken | 1 : 0..* | Tokens are single-use and expire. |
| User → EmailDelivery | 1 : 0..* | Email is addressed to one account. |
| User → AuditEvent | 1 : 0..* | Optional actor for system events. |
| Train → Route | 1 : 0..* | At most one active route; old versions remain. `[BR A-04]` |
| Route → RouteStop | 1 : 2..* | A bookable route has at least two ordered stops. `[BR S-01]` |
| Station → RouteStop | 1 : 0..* | A station can appear on many routes. |
| Route → Trip | 1 : 0..* | Trips are dated instances of a route. |
| Trip → Seat | 1 : 100 | Every trip exposes exactly 100 seats. `[PRD §8.3]` |
| Trip → Booking | 1 : 0..* | Many bookings per trip. |
| Booking → Passenger | 1 : 0..* | A booking has at least one passenger at confirmation; none yet while seats are held. `[BR B-04]` |
| Booking → Seat | 1 : 0..* | Seats currently reserved by the booking; released on failure/expiry. `[BR H-10]` |
| Passenger → Seat | 1 : 1 | A passenger occupies exactly one seat; a seat has at most one passenger. |
| Booking → Payment | 1 : 0..* | Many attempts; at most one success. `[BR P-04]` |
| Booking → EmailDelivery | 1 : 0..* | Confirmation email per booking. |

**Why `Booking → Seat` is 0..\***: a failed or expired booking keeps its record but releases its seats, so it may have zero current seat links. Seat links are current allocation, not history `[UNRESOLVED DM-14]`.

---

## 6. Lifecycles

### 6.1 Booking

```mermaid
stateDiagram-v2
    [*] --> pending_payment: hold created
    pending_payment --> confirmed: payment captured
    pending_payment --> failed: payment declined
    pending_payment --> expired: hold expires
    confirmed --> [*]
    failed --> [*]
    expired --> [*]
```

| From | To | Trigger | Side effects |
|------|----|---------|--------------|
| — | `pending_payment` | Passenger holds seats | Seats → `held`; hold deadline set. `[BR H-03]` |
| `pending_payment` | `confirmed` | Gateway success verified | Seats → `booked`; PNR set; email queued. `[BR B-10]` |
| `pending_payment` | `failed` | Definitive decline | Seats released. `[BR P-09]` |
| `pending_payment` | `expired` | Hold deadline passes | Seats released. `[BR H-10]` |

`confirmed`, `failed`, and `expired` are terminal. `[BR B-03]`

### 6.2 Seat

```mermaid
stateDiagram-v2
    [*] --> available
    available --> held: booking created
    held --> booked: payment captured
    held --> available: hold expired or payment failed
    booked --> [*]
```

| From | To | Trigger | Guard |
|------|----|---------|-------|
| — | `available` | Trip created | Seat rows 1–100 generated. |
| `available` | `held` | Booking created | All requested seats available. `[BR H-03]` |
| `held` | `booked` | Payment captured | Booking still within hold window. `[BR B-09]` |
| `held` | `available` | Expiry or decline | No captured payment. `[BR H-10, P-09]` |
| `booked` | — | — | Terminal; no cancellation. `[PRD §6.2]` |

### 6.3 Payment

```mermaid
stateDiagram-v2
    [*] --> initiated
    initiated --> pending: sent to gateway
    pending --> succeeded: captured
    pending --> failed: declined
    pending --> pending: unknown outcome, reconcile
    succeeded --> [*]
    failed --> [*]
```

- Only `succeeded` confirms a booking. `[BR P-02]`
- `pending` with an unknown outcome is reconciled before any confirmation. `[BR P-10]`
- A late success after hold expiry is `[UNRESOLVED DM-15]` (business rules U-07, launch blocker).

### 6.4 Trip

```mermaid
stateDiagram-v2
    [*] --> scheduled
    scheduled --> departed: departure time reached
    departed --> completed: arrival time reached
    scheduled --> deactivated: admin deactivates
    deactivated --> [*]
    completed --> [*]
```

- No new bookings after departure. `[BR S-17]`
- Deactivating a trip with confirmed bookings is `[UNRESOLVED DM-16]` (business rules C-03).
- Status may be derived from time rather than stored `[UNRESOLVED DM-05]`.

### 6.5 User

```mermaid
stateDiagram-v2
    [*] --> unverified
    unverified --> active: email verified
    active --> deactivated: admin deactivates
    deactivated --> active: admin reactivates
```

- An unverified user can search but cannot hold or book. `[BR H-01]`
- A deactivated user cannot sign in or act; their bookings persist. `[BR R-08]`

### 6.6 Route versioning

```mermaid
stateDiagram-v2
    [*] --> active: route created
    active --> superseded: new version created
    superseded --> [*]
```

- Once a trip references a route, the route and its stops are immutable. `[BR A-04]`
- Trips keep referencing the version they were created with.

### 6.7 EmailDelivery

| Status | Meaning | Next |
|--------|---------|------|
| `queued` | Persisted, not yet attempted | `sending` |
| `sending` | Attempt in progress | `sent` or `failed` |
| `sent` | Delivered to provider | Terminal |
| `failed` | Attempt failed | Retried up to a limit, then terminal |

- Retry policy is `[ASSUMPTION DM-12]` (backoff, then log).
- A failed email never changes booking state. `[BR E-05]`

### 6.8 AuthToken

| Status | Meaning |
|--------|---------|
| Issued | `used_at` null and `expires_at` in the future |
| Used | `used_at` set; cannot be reused |
| Expired | `expires_at` passed; a new token is required |

---

## 7. Invariants

These must hold at all times and be enforced by constraints or transactions.

| ID | Invariant | Source |
|----|-----------|--------|
| I-01 | `Seat(trip_id, number)` is unique. | `[PRD §3, NFR-1]` |
| I-02 | Every trip has exactly 100 seats, numbered 1–100. | `[PRD §8.3]` |
| I-03 | A seat's booking, if set, belongs to the same trip. | `[DERIVED]` |
| I-04 | A passenger's seat, if set, belongs to the same booking's trip. | `[DERIVED]` |
| I-05 | `Booking.total_amount = seat_count × Trip.fare_amount` at hold time. | `[BR B-07]` |
| I-06 | A booking has at most one `succeeded` payment. | `[BR P-04]` |
| I-07 | A `confirmed` booking has every seat in `booked` and one passenger per seat. | `[BR B-10]` |
| I-08 | A `held` seat has a booking and a `hold_expires_at`; past that time it is treated as available. | `[BR H-03, H-11]` |
| I-09 | A `booked` seat never returns to `available`. | `[PRD §6.2]` |
| I-10 | `RouteStop.sequence` is unique per route and strictly increasing. | `[BR S-01, S-03]` |
| I-11 | `RouteStop.offset_minutes` is strictly increasing, starting at 0. | `[BR S-03]` |
| I-12 | A trip's boarding station precedes its alighting station on the route. | `[BR A-01]` |
| I-13 | `Booking.pnr` is unique and immutable. | `[BR B-11]` |
| I-14 | `User.email` is unique and verified before booking. | `[PRD FR-5, FR-6]` |
| I-15 | No confirmed booking exists without a captured payment. | `[BR B-09]` |
| I-16 | A passenger count equals the booking's seat count at confirmation. | `[BR A-11]` |
| I-17 | At most one `active` route exists per train. | `[BR A-04]` |
| I-18 | A station appears at most once per route. | `[BR A-01]` |
| I-19 | A route has at least two stops before it can be used by a trip. | `[DERIVED]` |

---

## 8. Transaction boundaries

| Operation | Atomic writes | Notes |
|-----------|---------------|-------|
| Register | User + AuthToken + EmailDelivery | Verification email queued in the same transaction. |
| Create route | Route + RouteStops | Offsets validated before insert. |
| Create trip | Trip + 100 Seats | All-or-nothing; seats generated from capacity. |
| Create hold | Booking + Seat allocations | Unique constraint on `(trip_id, number)` resolves races. `[BR H-04]` |
| Save passengers | Passenger rows | Must match held seat count. `[BR A-11]` |
| Confirm | Payment + Booking + Seats + EmailDelivery | One transaction; email is queued, not sent inline. `[BR B-10]` |
| Fail/expire | Booking + Seat releases | Idempotent. `[BR H-10]` |

**Race handling:** the database unique constraint on seats is the final authority. Application-level checks alone are insufficient. `[PRD NFR-1, NFR-2]`

---

## 9. Authorization in the model

| Actor | Model rule |
|-------|------------|
| Guest | May read stations, routes, trips, and seat availability. No writes. |
| Passenger | Writes to `Booking`, `Passenger`, `Payment` only where `Booking.user_id = actor.id`. Reads own bookings only. |
| Operator | Writes to `Train`, `Route`, `RouteStop`, `Trip`; reads bookings on trips (all trips until U-10 is decided). Cannot write `Station`, `User`, or roles. |
| Admin | All operator rights plus `Station`, `User.role`, and user deactivation. Cannot cancel confirmed bookings. |
| System | Writes `Payment` status from gateway callbacks, `Seat` status, `EmailDelivery`, and `AuditEvent`. |

Ownership is a property of the model (`Booking.user_id`), not only of the endpoint. `[BR R-03]`

---

## 10. Deliberately absent

The following are not modeled because they are out of MVP scope:

- Cancellation, Refund, RefundStatus.
- Waitlist, RAC, upgrade.
- Coach, SeatClass, Quota, Concession.
- Discount, PromoCode, LoyaltyAccount.
- TripCancellation and mass rebooking.
- Notification channels other than transactional email.
- PNR as a separate entity (it is a unique attribute of `Booking`).
- Hold as a separate aggregate (it is the `pending_payment` state of `Booking` plus seat allocation). `[ASSUMPTION DM-17]`

---

## 11. Open modeling decisions and assumptions

| ID | Type | Decision | Impact | Lean (not approved) |
|----|------|----------|--------|---------------------|
| DM-01 | Assumption | Is `User.status` needed separately from `email_verified_at`? | Account lifecycle and deactivation | Yes: `unverified`, `active`, `deactivated` |
| DM-02 | Assumption | Does `Train` need an active/inactive status? | Retiring trains without deleting history | Yes |
| DM-03 | Unresolved | Is `Trip.train_id` stored or derived through `Route`? | Query simplicity vs. redundancy | Derived through route; validate at creation |
| DM-04 | Unresolved | PRD says a train has one route; immutability requires versions | Cardinality and history | `Train 1—* Route`, one active |
| DM-05 | Unresolved | Is trip status stored or derived from times? | Scheduled jobs vs. computed reads | Derived, with an explicit `deactivated` flag |
| DM-06 | Unresolved | Can a trip's fare or times change after bookings exist? | Price integrity (business rules U-02) | Fare locked at hold; times immutable once booked |
| DM-07 | Unresolved | How is an unknown payment outcome represented? | Reconciliation and status model | `pending` with a reconciliation flag |
| DM-08 | Unresolved | What is the auth token lifetime? | Security vs. friction (U-09) | 24 hours |
| DM-09 | Assumption | Physical `Seat` entity vs. trip-scoped `Seat` rows? | Schema shape and joins | Trip-scoped rows; physical identity is (train, number) |
| DM-10 | Unresolved | Can passenger details be corrected after confirmation? | Support and data accuracy (U-06) | No correction path |
| DM-11 | Assumption | Are raw gateway payloads stored? | Debuggability vs. privacy | No; store reference and status only |
| DM-12 | Assumption | Is email delivery persisted with retries? | Reliability and complexity | Yes, `EmailDelivery` with backoff |
| DM-13 | Unresolved | What is the audit event scope? | Debuggability vs. volume (PRD D13) | Booking, payment, role, inventory changes |
| DM-14 | Assumption | Is seat allocation history required? | Audit and reporting | No; current allocation only |
| DM-15 | Unresolved | What happens on payment success after hold expiry? | **Launch blocker** (U-07, C-05) | Reconcile; confirm only if seats are still free, otherwise manual reversal |
| DM-16 | Unresolved | What happens to bookings when a trip is deactivated? | **Launch blocker** (C-03) | Forbid deactivation when confirmed bookings exist |
| DM-17 | Assumption | Is `Hold` a separate aggregate? | Model complexity and lifecycle clarity | No; `pending_payment` booking + seat allocation |
| DM-18 | Unresolved | Are routes reusable across trains? | Inventory modeling | No; route belongs to one train (PRD) |

---

## 12. Traceability

| Business rules | Model elements |
|----------------|----------------|
| BR-S-01 to BR-S-20 (schedules) | Train, Route, RouteStop, Trip |
| BR-A-01 to BR-A-12 (segments, availability) | Booking (segment fields), Seat, Trip |
| BR-H-01 to BR-H-13 (holds) | Booking (`pending_payment`, `hold_expires_at`), Seat (`held`) |
| BR-B-01 to BR-B-18 (booking) | Booking, Passenger, Seat |
| BR-P-01 to BR-P-14 (payments) | Payment, Booking, Seat |
| BR-E-01 to BR-E-09 (email) | AuthToken, EmailDelivery |
| BR-R-01 to BR-R-24 (permissions) | User.role, Booking.user_id |
| NFR-1 to NFR-3 (correctness) | Seat unique constraint, transaction boundaries, invariants |
