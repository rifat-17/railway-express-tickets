# Epics — Railway Ticket Booking Platform

- **Status:** Draft for review — **no implementation authorized until approved**
- **Owner:** Product / Agile delivery
- **Version:** 0.1
- **Last updated:** 2026-12-01
- **Derived from:** `docs/PRD.md` v0.2, `docs/BUSINESS_RULES.md` v0.1, `docs/SYSTEM_ARCHITECTURE.md` v0.1, `docs/API_SPECIFICATION.md` v1.0, `docs/DOMAIN_MODEL.md` v0.1, `docs/DATABASE_DESIGN.md` v0.1, `docs/TECH_STACK.md`, `docs/CODING_STANDARDS.md`
- **Companion document:** [`docs/PRODUCT_BACKLOG.md`](PRODUCT_BACKLOG.md) (story statements, sizing, dependencies, open decisions)

---

## 1. Purpose and how to read this document

This document groups the approved MVP requirements into twelve delivery epics. It does not introduce features: every epic and story traces to a PRD functional requirement (FR-x), non-functional requirement (NFR-x), approved decision (D-x / AD-x), or a documented technical enabler.

**Rules applied**

1. **No invented scope.** Anything in `PRD §6.2` (explicit exclusions) is absent from these epics.
2. **No silent resolution.** Where approved documents disagree or a decision is untagged `[UNRESOLVED]`, the affected epic/story is marked **Blocked** and the decision is listed in `PRODUCT_BACKLOG.md §11`. Implementation waits.
3. **No overlap.** Each capability has exactly one owning epic. Cross-epic needs are expressed as dependencies, not duplicated stories.
4. **Vertical where possible.** Epics are capability slices; stories inside them are independently deliverable and testable.

### 1.1 Source gaps found during analysis

The following documents were requested as approved inputs but **do not exist in the repository**:

| Expected document | Actual state | Mitigation used here |
|---|---|---|
| `docs/USE_CASE_SPECIFICATION.md` | Missing | No use-case catalogue exists; stories are traced to FR/BR IDs and PRD §7 criteria instead |
| `docs/ACCEPTANCE_CRITERIA.md` | Missing | Acceptance IDs are taken from `PRD §7` (`AC-1.1` … `AC-8.4`) |
| `docs/REQUIREMENTS_TRACEABILITY.md` | Missing | Traceability rebuilt in `PRODUCT_BACKLOG.md §12` from PRD/BUSINESS_RULES/Architecture |

Also note: the repository currently contains **documentation only**. There is no `client/` or `server/` code. `client/` and `server/` story targets therefore describe planned repositories defined in `SYSTEM_ARCHITECTURE.md §2.2`, not existing code.

### 1.2 Status legend (epic and story)

| Mark | Meaning |
|---|---|
| **Ready** | Approved requirements are sufficient to build and test. |
| **Ready\*** | Buildable, but at least one acceptance detail depends on an open decision; must not hard-code the unresolved behavior. |
| **Blocked** | A named decision or missing contract must be approved first. Do not start. |
| **P1** | PRD priority P1 (nice to have); not required for the P0 MVP demo. |

---

## 2. Epic map

| Epic | Title | Priority | Primary repo(s) | Stories | Points |
|---|---|---|---|---|---|
| E-01 | Engineering Foundation & Delivery Pipeline | P0 — gate | docs, server, client | 13 | 43 |
| E-02 | Identity, Authentication & Authorization | P0 — critical path | server, client | 10 | 44 |
| E-03 | Inventory Management (Stations, Trains, Routes, Trips) | P0 — critical path | server, client | 8 | 36 |
| E-04 | Search & Trip Discovery | P0 — critical path | server, client | 8 | 33 |
| E-05 | Seat Selection, Holds & Expiry | P0 — critical path | server, client | 8 | 27 |
| E-06 | Passenger Details & Checkout Pricing | P0 — critical path | server, client | 4 | 15 |
| E-07 | Payments & Booking Confirmation | P0 — critical path | server, client | 13 | 56 |
| E-08 | PNR, Tickets & Booking History | P0 — critical path | server, client | 6 | 21 |
| E-09 | Transactional Email | P0 — critical path | server | 6 | 23 |
| E-10 | Operator & Admin Oversight | P0/P1 — mixed | server, client | 5 | 19 |
| E-11 | Security, Audit & Observability | P0 — launch hardening | server | 7 | 19 |
| E-12 | Accessibility, Responsive UX & End-to-End Quality | P0 — launch hardening | client, server | 4 | 18 |
| | **Total** | | | **92** | **354** |

```mermaid
flowchart LR
    E01["E-01 Foundation"] --> E02["E-02 Identity"]
    E02 --> E03["E-03 Inventory"]
    E01 --> E03
    E03 --> E04["E-04 Search"]
    E04 --> E05["E-05 Holds"]
    E05 --> E06["E-06 Passenger details"]
    E06 --> E07["E-07 Payments"]
    E07 --> E08["E-08 PNR & history"]
    E02 --> E09["E-09 Email"]
    E07 --> E09
    E02 --> E10["E-10 Operator/admin"]
    E03 --> E10
    E07 --> E10
    E01 --> E11["E-11 Security/audit"]
    E02 --> E11
    E05 --> E12["E-12 A11y & E2E"]
    E07 --> E12
    E08 --> E12
```

The arrows express hard prerequisites only. Stories inside E-11 and E-12 run continuously alongside feature epics rather than at the end.

---

## 3. Epic details

### E-01 — Engineering Foundation & Delivery Pipeline

- **Priority:** P0 — gate for every other epic
- **Business value:** Makes the product buildable, testable, deployable, and safe to change. Directly serves O5 (simple to operate), NFR-6 (secrets), NFR-12 (maintainability), NFR-13 (deployability), and release criteria 7–8.
- **Description:** Establish the two-repository split (`client/`, `server/`), strict TypeScript tooling, validated environment configuration, a MongoDB replica-set connection with a transaction unit of work, the idempotent schema/index/validator setup, the shared HTTP foundation (envelope, request IDs, Zod validation, error mapping), structured PII-safe logging, the backend test harness, CI, deployment configuration, health probes, and the operational first-admin bootstrap. Also closes the specification gaps that gate delivery.
- **In scope:** tooling and configuration; cross-cutting backend infrastructure; CI; deployment; documentation reconciliation.
- **Out of scope:** business endpoints, UI screens, payment/email adapters (owned by E-02/E-07/E-09).
- **Requirement anchors:** NFR-4, NFR-5, NFR-6, NFR-12, NFR-13; `SYSTEM_ARCHITECTURE.md` §2, §5.3, §6, §11, §12, §13; `CODING_STANDARDS.md` §1–§7; `TECH_STACK.md` §2.
- **Exit criteria:** a clean checkout type-checks, lints, and passes an empty integration test against a replica-set MongoDB; the app boots only with a valid environment; `/api/health` and `/api/health/ready` respond; CI runs on pull requests.
- **Dependencies:** none. **Blocks:** all other epics.

| Story | Title | Pts | Status |
|---|---|---|---|
| E01-S01 | Monorepo skeleton and strict TypeScript tooling | 3 | Ready |
| E01-S02 | Zod-validated environment configuration | 2 | Ready |
| E01-S03 | MongoDB replica-set connection and UnitOfWork | 5 | Ready |
| E01-S04 | Idempotent schema, validator and index setup | 5 | Blocked (D-01, D-09, D-16) |
| E01-S05 | Shared HTTP foundation and error envelope | 5 | Ready |
| E01-S06 | Structured logging with PII redaction | 3 | Ready |
| E01-S07 | Backend test harness with replica-set memory MongoDB | 3 | Ready |
| E01-S08 | CI pipeline for typecheck, lint and tests | 3 | Ready |
| E01-S09 | Deployment configuration and health probes | 3 | Ready |
| E01-S10 | Operational first-admin and reference-data bootstrap | 3 | Ready |
| E01-S11 | OpenAPI generation from Zod schemas | 2 | P1 |
| E01-S12 | Reconcile conflicting specifications and record decisions | 3 | Ready (gate) |
| E01-S13 | Publish missing acceptance-criteria and traceability documents | 3 | Ready |

**Risks:** the schema setup story cannot be finalized until the inventory model (D-01) and PNR format (D-09) are approved. E01-S12/E01-S13 are process work with a hard dependency on product-owner approval, not engineering effort.

---

### E-02 — Identity, Authentication & Authorization

- **Priority:** P0 — critical path
- **Business value:** Only verified, correctly authorized users can book; passengers see only their own data; operators and admins are separated. Serves O1 (end-to-end booking), NFR-4 (security), and PRD §2 role rules.
- **Description:** Integrate Better Auth on the Express backend with the MongoDB adapter and a server-managed `role` field; deliver registration, email verification, sign-in/out, session handling, password reset (P1), and user deactivation (P1). Build the reusable RBAC + object-ownership policy layer that every protected endpoint uses. Build the corresponding Next.js auth surfaces.
- **In scope:** FR-5 to FR-9, FR-32, FR-33 (P1); BR-R-01 to BR-R-08; Better Auth client integration.
- **Out of scope:** booking ownership rules (enforced in E-08), operator/admin business screens (E-10), rate limiting (E-11).
- **Requirement anchors:** FR-5–FR-9, FR-32, FR-33; AC-2.1–AC-2.5, AC-6.2, AC-7.4, AC-8.2–AC-8.3; D5, D11; AD-06, AD-07; `SYSTEM_ARCHITECTURE.md` §7–§8; `API_SPECIFICATION.md` §2, §9.3–9.4.
- **Exit criteria:** a new user can register, verify, sign in, and sign out; unverified users are refused at the booking boundary; role and ownership middleware deny all negative-test cases.
- **Dependencies:** E-01. **Blocks:** E-03, E-05, E-06, E-07, E-08, E-10.

| Story | Title | Pts | Status |
|---|---|---|---|
| E02-S01 | Better Auth server integration with MongoDB and role field | 5 | Ready |
| E02-S02 | Registration with unique email and verification trigger | 5 | Ready |
| E02-S03 | Email verification flow and booking gate | 5 | Ready\* (D-13) |
| E02-S04 | Sign-in, sign-out and session handling | 3 | Ready |
| E02-S05 | Authentication UI (register, login, verify, session header) | 5 | Ready |
| E02-S06 | RBAC and object-ownership policy layer | 5 | Ready |
| E02-S07 | Admin user listing and role assignment API | 5 | Ready |
| E02-S08 | Admin user and role management UI | 3 | Ready |
| E02-S09 | Password reset flow | 5 | P1 |
| E02-S10 | User deactivation | 3 | P1, Blocked (D-18, D-20) |

**Risks:** cross-origin cookie configuration between `client/` and `server/` is the main technical risk (`TECH_STACK.md §2.5`). Better Auth owns the `users`/`sessions` schema, so role reads must be fresh per request (BR-R-07).

---

### E-03 — Inventory Management (Stations, Trains, Routes, Trips)

- **Priority:** P0 — critical path
- **Business value:** Without operator-created supply there is nothing to search or book. Serves FR-28, FR-29, FR-31 and O1.
- **Description:** Admin station maintenance; operator train registry; immutable versioned routes with validated ordered stops; dated trip creation that materializes exactly 100 seat records. Includes the operator and admin console screens for these actions.
- **In scope:** FR-28, FR-29, FR-31; AC-7.1–AC-7.3, AC-8.1, AC-8.4; BR-S-01–BR-S-11; `API_SPECIFICATION.md` §8.1–8.4, §9.1–9.2.
- **Out of scope:** search (E-04), seat availability reads (E-04), occupancy/manifest reporting (E-10), trip deactivation (E-10-S05, blocked).
- **Requirement anchors:** FR-28, FR-29, FR-31; AC-7.1–AC-7.3, AC-8.1, AC-8.4; BR-S-01–BR-S-11; AD-05; DB §4.3–4.7.
- **Exit criteria:** an admin can create and deactivate a station; an operator can create a train, a valid route, and a trip whose 100 seats exist atomically; invalid duplicates and non-increasing offsets are rejected with the specified error codes.
- **Dependencies:** E-01, E-02. **Blocks:** E-04, E-05, E-10.

| Story | Title | Pts | Status |
|---|---|---|---|
| E03-S01 | Station administration API (create, update, deactivate) | 5 | Ready |
| E03-S02 | Public active-station listing API | 2 | Ready |
| E03-S03 | Train create and list API | 3 | Ready |
| E03-S04 | Immutable route-version API with stop validation | 5 | Ready |
| E03-S05 | Trip creation with atomic 100-seat materialization | 8 | Blocked (D-01, D-19) |
| E03-S06 | Operator train and route management UI | 5 | Ready |
| E03-S07 | Operator trip scheduling UI | 5 | Ready |
| E03-S08 | Admin station management UI | 3 | Ready |

**Risks:** the seat materialization shape depends entirely on the unresolved inventory model. `route.trainId` denormalization on trips is an open modelling decision (DB-08) but the lean is documented.

---

### E-04 — Search & Trip Discovery

- **Priority:** P0 — critical path
- **Business value:** The passenger's entry point. Converts inventory into bookable demand and makes price/availability obvious before commitment (O1, O3).
- **Description:** Guest trip search by origin, destination, and date with route-order, departure, and availability filtering; sorting (P1); trip details with the stop timetable; the segment-aware seat map data endpoint; and the responsive, accessible search/trip/seat-map UI.
- **In scope:** FR-1–FR-4; AC-1.1–AC-1.4, AC-3.1–AC-3.2; BR-S-14–BR-S-20; `API_SPECIFICATION.md` §3–§4.
- **Out of scope:** hold creation (E-05), auto-assignment (E-05), fare calculation for checkout (E-06).
- **Requirement anchors:** FR-1–FR-4; AC-1.1–AC-1.4; NFR-7, NFR-10, NFR-11; BR-S-14–BR-S-20, BR-A-05–BR-A-08.
- **Exit criteria:** a guest can search a valid future date and see only matching, non-departed trips with an availability count; invalid input produces field-level messages and an empty state; the seat map reflects held/booked seats and is keyboard usable.
- **Dependencies:** E-01, E-03. **Blocks:** E-05, E-12.

| Story | Title | Pts | Status |
|---|---|---|---|
| E04-S01 | Trip search matching, ordering and input validation | 5 | Ready\* (D-06) |
| E04-S02 | Availability projection for search results | 5 | Blocked (D-01) |
| E04-S03 | Sort search results by departure or fare | 2 | P1 |
| E04-S04 | Trip details and stop-timetable API | 3 | Ready |
| E04-S05 | Search UI with URL state, validation and empty state | 5 | Ready |
| E04-S06 | Trip details page | 3 | Ready |
| E04-S07 | Segment seat-map availability API | 5 | Blocked (D-01) |
| E04-S08 | Accessible interactive seat map | 5 | Ready\* (D-01) |

**Risks:** the departure cutoff (origin vs boarding station) changes which trips appear for intermediate stops. Search performance must be validated against the `trips` multikey index (NFR-7).

---

### E-05 — Seat Selection, Holds & Expiry

- **Priority:** P0 — critical path
- **Business value:** Prevents overselling and seat churn while a passenger completes checkout (O2, NFR-1, NFR-2). This is the highest-correctness-risk area of the product.
- **Description:** Atomic all-or-nothing hold creation, idempotent retry behavior, structured seat-conflict responses, optional auto-assignment, the 10-minute expiry sweeper, timestamp-authoritative logical expiry, optional explicit release (blocked), and a dedicated concurrency test suite.
- **In scope:** FR-10–FR-12, FR-17; AC-3.1–AC-3.5; BR-H-01–BR-H-13; NFR-1, NFR-2; `API_SPECIFICATION.md` §5.1, §5.6.
- **Out of scope:** passenger detail capture (E-06), payment (E-07).
- **Requirement anchors:** FR-10–FR-12, FR-17; AC-3.3–AC-3.5; BR-H-01–BR-H-13; DB §6–§8.
- **Exit criteria:** two simultaneous requests for the last seat produce exactly one `201` and one `409 SEAT_CONFLICT` naming the seat; an expired hold never reduces availability even before the sweeper runs; a duplicate hold request returns the same booking.
- **Dependencies:** E-01, E-02, E-03, E-04. **Blocks:** E-06, E-07, E-12.

| Story | Title | Pts | Status |
|---|---|---|---|
| E05-S01 | Atomic multi-seat claim on hold creation | 5 | Blocked (D-01) |
| E05-S02 | Idempotent hold creation and conflict contract | 3 | Blocked (D-01) |
| E05-S03 | Auto-assign lowest available seats | 3 | Blocked (D-01, D-17) |
| E05-S04 | Hold countdown and expiry UX | 5 | Ready\* (D-01) |
| E05-S05 | Hold-expiry sweeper job | 3 | Blocked (D-01) |
| E05-S06 | Timestamp-authoritative expiry in availability and claim queries | 3 | Blocked (D-01) |
| E05-S07 | Explicit hold release | 2 | Blocked (D-07) |
| E05-S08 | Last-seat concurrency and expiry test suite | 3 | Blocked (D-01) |

**Risks:** every story except the client countdown depends on the inventory model decision. A mistake here is a money/seat-integrity defect, not a cosmetic bug.

---

### E-06 — Passenger Details & Checkout Pricing

- **Priority:** P0 — critical path
- **Business value:** Captures the traveller manifest required to travel and guarantees the displayed total equals the charge (O3, FR-15).
- **Description:** Save exactly one passenger record per held seat with field-level validation; compute and lock the booking total server-side; provide the checkout form, price summary, and payment launch surface.
- **In scope:** FR-13, FR-15; AC-4.1–AC-4.3; BR-A-10–BR-A-12, BR-B-04–BR-B-07; `API_SPECIFICATION.md` §5.2.
- **Out of scope:** payment session creation (E-07), post-confirmation correction (unresolved U-06).
- **Requirement anchors:** FR-13, FR-15; AC-4.1–AC-4.3; NFR-4, NFR-10, NFR-11.
- **Exit criteria:** a passenger count that does not equal the held seat count is rejected; no client-supplied amount is accepted; the checkout summary always equals `seats × locked fare`.
- **Dependencies:** E-02, E-05. **Blocks:** E-07.

| Story | Title | Pts | Status |
|---|---|---|---|
| E06-S01 | Passenger details API with count and seat validation | 5 | Ready\* (D-12) |
| E06-S02 | Server-authoritative total calculation | 2 | Ready |
| E06-S03 | Checkout passenger form | 5 | Ready |
| E06-S04 | Checkout summary and payment launch UI | 3 | Ready\* (D-01) |

**Risks:** if whole-trip inventory is approved instead of segment inventory, the passenger/segment fields in the API contract still hold, but the form must not promise segment reuse.

---

### E-07 — Payments & Booking Confirmation

- **Priority:** P0 — critical path
- **Business value:** Converts a hold into revenue and a confirmed ticket without double-charging or double-confirming (O1, O2, O3). Release criteria 2 and 3 depend on this epic.
- **Description:** SSLCommerz gateway port and adapter; hosted-checkout session initiation; server-to-server validation; success/fail/cancel return handling; IPN webhook; the atomic confirmation transaction (payment, booking, seats, PNR, email outbox, audit); failure handling; reconciliation job; duplicate-callback test suite; client redirect/confirmation handling. Late-payment and refund-remediation stories are documented but blocked.
- **In scope:** FR-16, FR-20–FR-23; AC-5.1–AC-5.4, AC-5.6; BR-P-01–BR-P-14; `API_SPECIFICATION.md` §6.
- **Out of scope:** passenger-initiated cancellation/refund (PRD §6.2); admin remediation until C-02 is approved.
- **Requirement anchors:** FR-16, FR-20–FR-23; NFR-1–NFR-3, NFR-6; D3, D10; AD-08.
- **Exit criteria:** a sandbox payment confirms exactly one booking, marks seats booked, issues one PNR, and queues one email; replayed IPN and duplicated success callbacks are no-ops; an amount mismatch is rejected and flagged.
- **Dependencies:** E-01, E-02, E-05, E-06; also E08-S01 (PNR), E09-S01 (outbox), E11-S03 (audit). **Blocks:** E-08, E-09, E-10, E-12.

| Story | Title | Pts | Status |
|---|---|---|---|
| E07-S01 | Payment gateway port and SSLCommerz adapter | 5 | Ready |
| E07-S02 | Idempotent checkout-session initiation endpoint | 3 | Ready |
| E07-S03 | SSLCommerz validation-API verification | 5 | Ready |
| E07-S04 | Success, fail and cancel return routes | 3 | Ready |
| E07-S05 | Replay-safe IPN webhook | 5 | Ready |
| E07-S06 | Atomic booking confirmation transaction | 8 | Ready |
| E07-S07 | Payment decline and hold-release handling | 3 | Blocked (D-04) |
| E07-S08 | Payment reconciliation job | 5 | Ready\* (D-02) |
| E07-S09 | Late payment success after hold expiry | 5 | Blocked (D-02) |
| E07-S10 | Admin refund initiation | 5 | Blocked (D-03) |
| E07-S11 | Admin remediation and refund listing | 3 | Blocked (D-03) |
| E07-S12 | Duplicate-callback and idempotency test suite | 3 | Ready |
| E07-S13 | Client payment redirect and confirmation handling | 3 | Ready\* (D-02) |

**Risks:** E07-S06 is an 8-point story that cannot be split without breaking atomicity; it is accepted at 8 and must be built test-first. The late-payment and refund decisions are **launch blockers** (BUSINESS_RULES §14). `API_SPECIFICATION.md §7` defines admin refund endpoints that are not in the PRD; they are held as blocked until scope is approved.

---

### E-08 — PNR, Tickets & Booking History

- **Priority:** P0 — critical path
- **Business value:** The passenger's proof of travel and the visible outcome of a successful booking (O4). Serves FR-16, FR-18, FR-19.
- **Description:** Unique PNR generation with retry; paginated own-booking list; booking detail by ID or PNR with owner/operator/admin authorization; the "My bookings" UI; the P1 ticket page; negative authorization tests.
- **In scope:** FR-16, FR-18, FR-19 (P1); AC-5.5, AC-6.1–AC-6.3; BR-B-11, BR-B-13, BR-B-15; `API_SPECIFICATION.md` §5.3–5.5.
- **Out of scope:** email delivery (E-09), operator manifests (E-10), booking correction (U-06).
- **Requirement anchors:** FR-16, FR-18, FR-19; AC-5.5, AC-6.1–AC-6.3; BR-R-03; DB-07.
- **Exit criteria:** every confirmed booking has a unique immutable PNR; a passenger sees only their bookings; requesting another user's booking returns the documented denial; the ticket page renders trip, passengers, seats, and amount.
- **Dependencies:** E-02, E-07. **Blocks:** E-12.

| Story | Title | Pts | Status |
|---|---|---|---|
| E08-S01 | PNR generation with uniqueness retry | 3 | Ready\* (D-09) |
| E08-S02 | Passenger booking list API | 3 | Ready |
| E08-S03 | Booking detail by ID and PNR with ownership checks | 5 | Ready |
| E08-S04 | My-bookings UI with status states | 5 | Ready |
| E08-S05 | Ticket page by PNR | 3 | P1 |
| E08-S06 | Booking authorization negative-test suite | 2 | Ready |

**Risks:** PNR length is inconsistent across documents (6–8 vs 8). Retry-on-duplicate must be implemented regardless of final format.

---

### E-09 — Transactional Email

- **Priority:** P0 — critical path
- **Business value:** Delivers the ticket and verifies identity; email failure must never lose a paid booking (O4, FR-26). Serves release criterion 4.
- **Description:** Durable MongoDB outbox and provider port (Resend lean); dispatcher worker with atomic claim, retry/backoff, and lease recovery; verification and confirmation templates; bounce handling (specification gap); and a test proving email failure does not roll back a confirmed booking.
- **In scope:** FR-24–FR-26, FR-27 (P1); AC-2.1, AC-5.1, AC-5.6; BR-E-01–BR-E-09; AD-09.
- **Out of scope:** marketing, SMS, push, in-app notifications (PRD §6.2).
- **Requirement anchors:** FR-24–FR-26; NFR-9; BR-E-01–BR-E-09; `SYSTEM_ARCHITECTURE.md` §10.
- **Exit criteria:** a confirmed booking always enqueues exactly one confirmation email within the same transaction; the dispatcher retries transient failures and never changes booking state; a provider outage leaves the booking confirmed.
- **Dependencies:** E-01; E-02 for verification triggers; E-07 for the confirmation-email trigger. E09-S01/S02 must precede E07-S06. **Blocks:** E-07-S06 indirectly (outbox row).

| Story | Title | Pts | Status |
|---|---|---|---|
| E09-S01 | Email outbox, provider port and Resend adapter | 5 | Ready\* (D-22) |
| E09-S02 | Idempotent dispatcher with retry and backoff | 5 | Ready |
| E09-S03 | Verification email template and trigger | 3 | Ready |
| E09-S04 | Booking confirmation email | 3 | Ready |
| E09-S05 | Bounce and undeliverable-address handling | 5 | Blocked (D-15) |
| E09-S06 | Email-failure isolation test | 2 | Ready |

**Risks:** the email provider choice is only a lean (U-ARCH-04), and bounce handling has no approved mechanism or acceptance criteria. Both need confirmation before E09-S05.

---

### E-10 — Operator & Admin Oversight

- **Priority:** P0/P1 — mixed
- **Business value:** Operators can run the service (occupancy, manifests) and admins can support users and investigate bookings. Serves FR-30, FR-33, FR-34.
- **Description:** Segment occupancy breakdown; trip booking manifest; operator occupancy/manifest UI; admin global booking search (P1); trip deactivation with a confirmed-booking guard (P1, blocked).
- **In scope:** FR-30, FR-33, FR-34; AC-7.3, AC-7.4; BR-R-12–BR-R-24; `API_SPECIFICATION.md` §8.5–8.6, §9.5.
- **Out of scope:** station/train/route/trip creation (E-03), user role management (E-02), audit viewing (E-11).
- **Requirement anchors:** FR-30, FR-33, FR-34; AC-7.3; BR-R-14, BR-R-22, BR-R-23.
- **Exit criteria:** an operator sees per-segment occupancy and the passenger manifest for a trip; a passenger is forbidden from both; an admin can find a booking by PNR or email.
- **Dependencies:** E-02, E-03, E-07. **Blocks:** none.

| Story | Title | Pts | Status |
|---|---|---|---|
| E10-S01 | Trip occupancy breakdown API | 5 | Blocked (D-01) |
| E10-S02 | Trip booking manifest API | 3 | Ready |
| E10-S03 | Operator occupancy and manifest UI | 5 | Blocked (D-01) |
| E10-S04 | Admin global booking search | 3 | P1 |
| E10-S05 | Trip deactivation with confirmed-booking guard | 3 | P1, Blocked (D-05, D-18) |

**Risks:** "operator sees all trips" is approved in architecture (U-ARCH-13) but still listed unresolved in business rules (U-10); the lean is all trips. FR-33 has no endpoint in the API contract.

---

### E-11 — Security, Audit & Observability

- **Priority:** P0 — launch hardening
- **Business value:** Protects passengers, money, and operator data; provides the evidence trail and operational signals needed to run the platform (NFR-4–NFR-6, D13). Release criterion 7 depends on it.
- **Description:** Rate limits on auth/hold/payment; CORS and security headers; audit-event emission for booking, payment, role, and inventory changes; append-only enforcement and admin audit query (P1); PII-redaction verification; minimum metrics; secrets scanning in CI.
- **In scope:** NFR-4–NFR-6; D13; AD-11; `SYSTEM_ARCHITECTURE.md` §11, §14; `API_SPECIFICATION.md` §9.6.
- **Out of scope:** alert routing tooling, external SIEM, penetration testing (not specified in approved docs).
- **Requirement anchors:** NFR-4, NFR-5, NFR-6; release criteria 7; D13; AD-11.
- **Exit criteria:** automated tests prove 401/403/ownership behavior; rate-limited endpoints return `429`; no PII or secret appears in structured logs or error responses; audit rows are written in the same transaction as their business change.
- **Dependencies:** E-01, E-02. **Blocks:** launch sign-off, not feature delivery.

| Story | Title | Pts | Status |
|---|---|---|---|
| E11-S01 | Rate limiting on auth, hold and payment routes | 3 | Ready |
| E11-S02 | CORS, security headers and cookie hardening | 2 | Ready |
| E11-S03 | Audit-event emission in business transactions | 5 | Ready |
| E11-S04 | Audit immutability and admin audit query | 3 | P1 |
| E11-S05 | PII redaction verification | 2 | Ready |
| E11-S06 | Minimum metrics signals | 3 | P1 |
| E11-S07 | Secrets scanning in CI | 1 | Ready |

**Risks:** metrics/alerting tooling (U-ARCH-08) is only a lean; stories here must not assume a specific vendor.

---

### E-12 — Accessibility, Responsive UX & End-to-End Quality

- **Priority:** P0 — launch hardening
- **Business value:** Makes the core flow usable by keyboard and small-screen users and proves the whole product works together (NFR-10, NFR-11, release criterion 6).
- **Description:** Automated WCAG 2.1 AA checks on core flows; 360px responsive verification; an end-to-end happy path against SSLCommerz sandbox; keyboard-only seat-selection verification.
- **In scope:** NFR-10, NFR-11; release criteria 1, 3, 4, 6.
- **Out of scope:** native mobile, offline mode, public-sector accessibility certification (not in PRD).
- **Requirement anchors:** NFR-10, NFR-11; `CODING_STANDARDS.md` §8.
- **Exit criteria:** axe reports no serious/critical violations on search, seat selection, checkout, and ticket pages; all flows work at 360px; the E2E happy path passes deterministically against the sandbox.
- **Dependencies:** E-04, E-05, E-06, E-07, E-08. **Blocks:** launch sign-off.

| Story | Title | Pts | Status |
|---|---|---|---|
| E12-S01 | Automated WCAG 2.1 AA checks on core flows | 5 | Ready |
| E12-S02 | 360px responsive verification | 3 | Ready |
| E12-S03 | End-to-end booking happy path against sandbox | 8 | Ready\* (D-02) |
| E12-S04 | Keyboard-only seat-selection verification | 2 | Ready |

**Risks:** the E2E path cannot assert late-payment behavior until D-02 is decided. Sandbox availability and test-data setup can make E12-S03 flaky.

---

## 4. Cross-epic dependencies and recommended sequencing

| Phase | Goal | Epics/stories | Notes |
|---|---|---|---|
| **Gate 0** | Close decisions and documentation before code | E01-S12, E01-S13; `PRODUCT_BACKLOG.md §11` | **Hard stop.** D-01 alone hard-blocks 53 points and soft-blocks 13 more. |
| **Phase 1** | Runnable foundation | E-01 (except S04); E09-S01; E11-S03 | CI, env, logging, test harness, outbox, audit |
| **Phase 2** | Identity and supply | E-02; E-03 (except S05) | Auth must precede any protected write. |
| **Phase 3** | Discover and hold | E-03-S05, E-04, E-05 | Requires D-01 approval. |
| **Phase 4** | Checkout and money | E-06, E-08-S01, E-07, E-09-S02–S06 | PNR generation precedes confirmation; outbox precedes it. |
| **Phase 5** | Ticket and support | E-08-S02–S06, E-10 | Booking history and oversight. |
| **Continuous** | Hardening | E-11, E-12 | Start rate limiting and logging early; finish before launch. |

**Parallelizable work:** E-11-S01/S02/S05/S07 and E-12-S02/S04 can proceed as soon as the relevant screens/endpoints exist. E09-S01 and E11-S03 are pulled into Phase 1 because E02-S02 and E07-S06 depend on them; deferring them creates a plan-level cycle.

---

## 5. Explicitly out of scope (no epics, no stories)

Per `PRD §6.2`, the following are excluded and must not appear in the backlog without a new approved PRD revision:

cancellation and refunds of any kind; waitlists, RAC, upgrades; seat classes, coaches, quotas, concessions; per-person ticket limits; multi-leg, connecting, or round trips; dynamic pricing, discounts, promo codes, loyalty; multiple payment methods or saved cards; SMS, push, or in-app notifications; native mobile apps and offline mode; real-time train tracking and platform information; reporting, exports, and financial reconciliation.

> **Note on `AGENTS.md`:** its testing guidance mentions cancellation tests. That conflicts with PRD §6.2 ("no cancellation"). The PRD takes precedence; no cancellation epic exists. This is recorded as D-21 in the backlog.

---

## 6. Approval gates before implementation

1. Approve this epic breakdown and the story priorities in `PRODUCT_BACKLOG.md`.
2. Resolve the launch-blocking decisions listed in `PRODUCT_BACKLOG.md §11`, starting with **D-01 (inventory model)**, **D-02 (late payment)**, **D-03 (refunds/remediation)**, **D-04 (decline vs retry)**, **D-05 (trip deactivation)**, and **D-06 (departure cutoff)**.
3. Confirm the missing acceptance-criteria and traceability documents (E01-S13) or explicitly waive them.
4. Confirm the P1 cut line for the MVP.

Until then, only E01-S12/E01-S13 (documentation) and non-committal spikes explicitly authorized by the product owner may proceed.
