# Product Backlog — Railway Ticket Booking Platform

- **Status:** Draft for review — **awaiting product-owner approval; no implementation authorized**
- **Version:** 0.1
- **Last updated:** 2026-12-01
- **Owner:** Product / Agile delivery
- **Companion document:** [`docs/EPICS.md`](EPICS.md)

**Approved inputs used**

| Document | Version / status | Use in this backlog |
|---|---|---|
| `docs/PRD.md` | v0.2, draft for review | Scope, FR-1–FR-34, NFR-1–NFR-13, AC-1.1–AC-8.4, O1–O5, D1–D14 |
| `docs/BUSINESS_RULES.md` | v0.1, draft for review | BR-S/A/H/B/P/E/R, C-01–C-09, A-01–A-20, U-01–U-14 |
| `docs/SYSTEM_ARCHITECTURE.md` | v0.1, draft for review | AD-01–AD-16, module boundaries, jobs, security, deployment |
| `docs/API_SPECIFICATION.md` | v1.0, approved for implementation | Endpoint contracts, error codes, envelopes, request/response shapes |
| `docs/DOMAIN_MODEL.md` | v0.1, draft | Entities, invariants I-01–I-19, transaction boundaries |
| `docs/DATABASE_DESIGN.md` | v0.1, draft | Collections, indexes, DB-01–DB-15 |
| `docs/TECH_STACK.md` | proposed for approval | Tooling, testing, deployment |
| `docs/CODING_STANDARDS.md` | proposed for approval | Layer rules, validation, logging, frontend standards |

### Input gaps (must be acknowledged before sign-off)

The request named three documents that **do not exist** in `docs/`:

- `docs/USE_CASE_SPECIFICATION.md`
- `docs/ACCEPTANCE_CRITERIA.md`
- `docs/REQUIREMENTS_TRACEABILITY.md`

Consequences:

1. Acceptance criteria IDs in this backlog come from **`PRD §7`** (`AC-1.1` … `AC-8.4`) and are the only approved stimulus/response criteria available.
2. No use-case catalogue exists; stories are traced to FR/BR instead.
3. Traceability in §12 was rebuilt from the PRD, business rules, architecture, and API specification.
4. Story **E01-S13** exists to publish the two missing quality documents, but it requires product-owner authorship/approval — engineering cannot invent acceptance criteria.

The repository also contains **no application code**. `client/` and `server/` are planned repositories per `SYSTEM_ARCHITECTURE.md §2.2`.

---

## 1. Conventions

### 1.1 Priority

| Priority | Meaning |
|---|---|
| **P0** | Required for the MVP and the release criteria in `PRD §11`. |
| **P1** | PRD "nice to have"; excluded from the P0 total and may be cut at review. |
| **P2** | Post-MVP. Nothing in this backlog is P2. |

### 1.2 Status

| Status | Meaning | Allowed action |
|---|---|---|
| **Ready** | Approved inputs are sufficient to build and test. | May be scheduled. |
| **Ready\*** | Buildable, but one acceptance detail depends on an open decision. | May start only if the unresolved behavior is isolated behind a flag/config and not assumed. |
| **Blocked** | A named decision or missing contract must be approved first. | **Do not start.** |

### 1.3 Repository targets

| Target | Meaning |
|---|---|
| `docs` | Specification, decision record, or traceability artifact. |
| `server` | Express.js + TypeScript backend in `server/`. |
| `client` | Next.js App Router frontend in `client/`. |
| `server` + `client` (coordinated) | One story whose definition of done requires changes in both repositories and a shared contract. |

### 1.4 Story ID scheme

`E<epic>-S<sequence>` — for example `E05-S01`. IDs are stable and never reused. Epic IDs are `E-01` … `E-12`.

---

## 2. Estimation assumptions

### 2.1 Scale and baseline

Story points are **relative effort and uncertainty**, not hours. Fibonacci values only: **1, 2, 3, 5, 8, 13**.

| Points | Baseline meaning |
|---|---|
| **1** | Trivial, low-risk change: config, CI tweak, documentation correction. |
| **2** | One small change plus tests, no new abstraction or integration. |
| **3** | Standard endpoint or screen: validation, happy path, error path, tests. |
| **5** | Multi-layer slice (schema/repository/service/HTTP or UI + API wiring), a new integration, or moderate uncertainty. |
| **8** | Cross-module, transactional, or concurrency-sensitive work; first-of-kind integration; requires design review and test-first delivery. |
| **13** | Too large to commit. Must be split before entering a sprint. None remain in this backlog — see §7. |

### 2.2 Assumptions

1. **Greenfield.** No `client/` or `server/` code exists; E-01 builds the baseline. No legacy migration effort is included.
2. **Familiar team.** Estimates assume developers fluent in TypeScript, Next.js App Router, Express, and the native MongoDB driver. Learning time is not separately estimated.
3. **Approved stack.** MongoDB Atlas replica set, Better Auth, SSLCommerz hosted checkout, and a transactional email provider are used as documented. Any replacement would invalidate affected estimates.
4. **Decisions are closed first.** Points assume the blocking decisions in §11 are resolved before the affected story starts. Decision latency is not estimated.
5. **Tests included.** Every point value includes unit/integration tests and the negative authorization cases relevant to that story. E2E and cross-cutting quality work is separately estimated in E-12.
6. **UI includes states.** Client points include loading, empty, validation, error, and responsive states, but not the dedicated accessibility audit (E-12).
7. **No environment waiting time.** Sandbox account approval, domain verification, and Atlas provisioning are operational prerequisites, not story points.
8. **P1 excluded from MVP totals.** The MVP commitment is the P0 set; P1 items remain visible but are not counted as release scope.
9. **Velocity is unknown.** The 354-point total must not be converted to dates until two sprints calibrate velocity. Re-estimate after the first increment.
10. **Blocked points are not "done later for free".** They carry unresolved business risk; resolving them may change scope and estimates.

### 2.3 Sizing summary

| Measure | Points | Stories |
|---|---:|---:|
| Total backlog | 354 | 92 |
| P0 total | 327 | 83 |
| P1 total | 27 | 9 |
| Blocked (all priorities) | 82 | 20 |
| — of which P0 blocked | 76 | 18 |
| — of which P1 blocked | 6 | 2 |
| Ready (including Ready\*) | 272 | 72 |
| P0 ready (including Ready\*) | 251 | 65 |

"Blocked" counts whole stories only. Stories marked **Ready\*** have an unresolved acceptance detail but are not counted as blocked.

---

## 3. Backlog at a glance

| Epic | Title | Stories | P0 pts | P1 pts | Blocked pts | Total pts |
|---|---|---:|---:|---:|---:|---:|
| E-01 | Engineering Foundation & Delivery Pipeline | 13 | 41 | 2 | 5 | 43 |
| E-02 | Identity, Authentication & Authorization | 10 | 36 | 8 | 3 | 44 |
| E-03 | Inventory Management | 8 | 36 | 0 | 8 | 36 |
| E-04 | Search & Trip Discovery | 8 | 31 | 2 | 10 | 33 |
| E-05 | Seat Selection, Holds & Expiry | 8 | 27 | 0 | 22 | 27 |
| E-06 | Passenger Details & Checkout Pricing | 4 | 15 | 0 | 0 | 15 |
| E-07 | Payments & Booking Confirmation | 13 | 56 | 0 | 16 | 56 |
| E-08 | PNR, Tickets & Booking History | 6 | 18 | 3 | 0 | 21 |
| E-09 | Transactional Email | 6 | 23 | 0 | 5 | 23 |
| E-10 | Operator & Admin Oversight | 5 | 13 | 6 | 13 | 19 |
| E-11 | Security, Audit & Observability | 7 | 13 | 6 | 0 | 19 |
| E-12 | Accessibility, Responsive UX & E2E Quality | 4 | 18 | 0 | 0 | 18 |
| | **Total** | **92** | **327** | **27** | **82** | **354** |

Priority of epics: E-01 … E-09 are on the critical path; E-10 mixes P0 and P1; E-11 and E-12 are P0 launch hardening.

---

## 4. Story catalogue

### Epic E-01 — Engineering Foundation & Delivery Pipeline

Business value: makes every later story buildable, testable, and deployable; protects secrets and personal data; closes specification gaps. Traces to NFR-4, NFR-5, NFR-6, NFR-12, NFR-13 and release criteria 7–8.

---

**E01-S01 — Monorepo skeleton and strict TypeScript tooling**

> As a developer, I want `client/` and `server/` scaffolded with strict TypeScript, linting, and formatting, so that every later story starts from a consistent, type-safe baseline.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** NFR-12; `CODING_STANDARDS.md §1`; `SYSTEM_ARCHITECTURE.md §2.2`. **Depends on:** —

---

**E01-S02 — Zod-validated environment configuration**

> As a platform operator, I want environment configuration validated at startup, so that the service fails fast instead of running with missing or malformed settings.

`P0` · **2 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-6, NFR-13; `SYSTEM_ARCHITECTURE.md §13.3`; `TECH_STACK.md §2.6`. **Depends on:** E01-S01.

---

**E01-S03 — MongoDB replica-set connection and UnitOfWork**

> As a backend developer, I want a single MongoDB replica-set client and a transaction unit of work, so that multi-document business operations are correct and reusable.

`P0` · **5 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-1–NFR-3; AD-03, AD-04; `SYSTEM_ARCHITECTURE.md §6`; `CODING_STANDARDS.md §5`. **Depends on:** E01-S02.

---

**E01-S04 — Idempotent schema, validator and index setup**

> As a backend developer, I want an idempotent script that applies collections, validators, and indexes, so that every environment enforces the same invariants.

`P0` · **5 pts** · **Blocked (D-01, D-09, D-16)** · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-1; `DATABASE_DESIGN.md §2.2, §10`; invariants I-01–I-19.
**Depends on:** E01-S03.
**Note:** the `seats` document shape (segment vs whole-trip), the PNR pattern, and the stale `sessions` note in architecture §6 must be settled first. The script itself is idempotent and safe to re-run.

---

**E01-S05 — Shared HTTP foundation and error envelope**

> As an API consumer, I want a consistent success and error envelope with request IDs and field-level validation errors, so that failures are predictable and never leak internals.

`P0` · **5 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** API §1.5–1.6; NFR-4; `CODING_STANDARDS.md §4`. **Depends on:** E01-S01.

---

**E01-S06 — Structured logging with PII redaction**

> As a platform operator, I want structured JSON logs with PII and secret redaction, so that incidents can be investigated without exposing personal data.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-5; `SYSTEM_ARCHITECTURE.md §11.1`; `CODING_STANDARDS.md §7`; PRD §9 E-28. **Depends on:** E01-S01.

---

**E01-S07 — Backend test harness with replica-set memory MongoDB**

> As a developer, I want a test harness that runs against a replica-set MongoDB, so that transactions and concurrency can be tested realistically in CI.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-12; `TECH_STACK.md §2.9`. **Depends on:** E01-S03.

---

**E01-S08 — CI pipeline for typecheck, lint and tests**

> As a developer, I want CI to typecheck, lint, and run tests on every pull request, so that regressions are caught before merge.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server` + `client`
**AC/rules:** NFR-12; `TECH_STACK.md §2.9`. **Depends on:** E01-S01, E01-S07.

---

**E01-S09 — Deployment configuration and health probes**

> As an operator, I want health and readiness probes plus documented environment configuration, so that the service can be deployed and monitored safely.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** NFR-13; API §10; `SYSTEM_ARCHITECTURE.md §13`. **Depends on:** E01-S03.

---

**E01-S10 — Operational first-admin and reference-data bootstrap**

> As an administrator, I want an operational bootstrap for the first admin account and reference data, so that the platform can be initialized without any user self-granting a role.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `server`
**AC/rules:** PRD §8.14; BR-R-05; AC-8.2 context. **Depends on:** E01-S02, E01-S03.

---

**E01-S11 — OpenAPI generation from Zod schemas**

> As an API consumer, I want interactive documentation generated from the same schemas used for validation, so that the contract cannot drift from the implementation.

`P1` · **2 pts** · P1 · Epic E-01 · **Repo:** `server`
**AC/rules:** `TECH_STACK.md §2.7`. **Depends on:** E01-S05.

---

**E01-S12 — Reconcile conflicting specifications and record decisions**

> As the product owner, I want conflicting statements across approved documents reconciled into recorded decisions, so that delivery teams do not implement contradictory behavior.

`P0` · **3 pts** · Ready (gate) · Epic E-01 · **Repo:** `docs`
**AC/rules:** all source documents; `BUSINESS_RULES.md §14`; §11 of this backlog. **Depends on:** product-owner approval.
**Note:** this is the Gate 0 task. It is documentation and decision work, not code. Nothing else starts first.

---

**E01-S13 — Publish missing acceptance-criteria and traceability documents**

> As the product owner, I want the missing acceptance-criteria and traceability documents published, so that every story has an authoritative, reviewable definition of done.

`P0` · **3 pts** · Ready · Epic E-01 · **Repo:** `docs`
**AC/rules:** PRD §7 (source criteria); §12 of this backlog (draft traceability). **Depends on:** E01-S12.

---

### Epic E-02 — Identity, Authentication & Authorization

Business value: only verified, correctly authorized users can book; passengers cannot see each other's data; operator and admin boundaries are enforced. Traces to FR-5–FR-9, FR-32, FR-33; NFR-4.

---

**E02-S01 — Better Auth server integration with MongoDB and role field**

> As the platform, I want Better Auth mounted on Express with the MongoDB adapter and a server-managed role field, so that all later features share one identity source.

`P0` · **5 pts** · Ready · Epic E-02 · **Repo:** `server`
**AC/rules:** FR-5, FR-8; D5; AD-06; BR-R-01; `SYSTEM_ARCHITECTURE.md §7.1`. **Depends on:** E01-S03, E01-S05.

---

**E02-S02 — Registration with unique email and verification trigger**

> As a new user, I want to register with my name, email, and password, so that I can create an account and start email verification.

`P0` · **5 pts** · Ready · Epic E-02 · **Repo:** `server`
**AC/rules:** AC-2.1, AC-2.2; FR-5, FR-24; BR-E-01; API §2.1. **Depends on:** E02-S01, E09-S01.

---

**E02-S03 — Email verification flow and booking gate**

> As a new user, I want to verify my email through a time-limited link, so that my account is trusted and I can unlock booking.

`P0` · **5 pts** · Ready\* (D-13) · Epic E-02 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** AC-2.3–AC-2.5; FR-6; BR-E-02, BR-E-03; API §2.5. **Depends on:** E02-S02, E02-S05, E09-S03.
**Note:** link TTL is unresolved (U-09, lean 24 hours). The gate `emailVerified === true` is approved and must be enforced regardless of TTL.

---

**E02-S04 — Sign-in, sign-out and session handling**

> As a registered user, I want to sign in and sign out with a secure session, so that my identity persists safely across visits.

`P0` · **3 pts** · Ready · Epic E-02 · **Repo:** `server`
**AC/rules:** FR-7; BR-R-06; API §2.2–2.3. **Depends on:** E02-S01.

---

**E02-S05 — Authentication UI (register, login, verify, session header)**

> As a visitor, I want register, login, and verification screens that reflect my session, so that I can authenticate without leaving the product.

`P0` · **5 pts** · Ready · Epic E-02 · **Repo:** `client`
**AC/rules:** AC-2.5; NFR-10, NFR-11; `SYSTEM_ARCHITECTURE.md §4.2`. **Depends on:** E02-S04.

---

**E02-S06 — RBAC and object-ownership policy layer**

> As the backend, I want reusable authentication, role, and ownership middleware, so that every protected endpoint enforces access consistently.

`P0` · **5 pts** · Ready · Epic E-02 · **Repo:** `server`
**AC/rules:** AC-6.2, AC-7.4, AC-8.3; BR-R-02–BR-R-04; AD-07; `SYSTEM_ARCHITECTURE.md §8`. **Depends on:** E02-S01, E02-S04.

---

**E02-S07 — Admin user listing and role assignment API**

> As an admin, I want to list users and assign exactly one role, so that operators and admins can be provisioned without self-service elevation.

`P0` · **5 pts** · Ready · Epic E-02 · **Repo:** `server`
**AC/rules:** AC-8.2; FR-32; API §9.3–9.4; BR-R-04. **Depends on:** E02-S06.

---

**E02-S08 — Admin user and role management UI**

> As an admin, I want a user and role management screen, so that role changes do not require direct database access.

`P0` · **3 pts** · Ready · Epic E-02 · **Repo:** `client`
**AC/rules:** AC-8.2; FR-32; NFR-10. **Depends on:** E02-S07.

---

**E02-S09 — Password reset flow**

> As a user, I want to reset my password by email, so that I can recover access without support intervention.

`P1` · **5 pts** · P1 · Epic E-02 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** FR-9, FR-27; API §2.6–2.7; BR-E-09. **Depends on:** E02-S04, E09-S01.

---

**E02-S10 — User deactivation**

> As an admin, I want to deactivate a user, so that abusive or departed accounts cannot act while their existing bookings remain valid.

`P1` · **3 pts** · **Blocked (D-18, D-20)** · Epic E-02 · **Repo:** `server`
**AC/rules:** FR-33; BR-R-08; PRD §9 E-27. **Depends on:** E02-S07.
**Note:** the API contract exposes no deactivation endpoint (see D-18), and the behaviour boundary (existing sessions, re-activation) needs confirmation.

---

### Epic E-03 — Inventory Management (Stations, Trains, Routes, Trips)

Business value: creates the supply that can be searched and sold. Traces to FR-28, FR-29, FR-31 and AC-7.1–AC-7.3, AC-8.1, AC-8.4.

---

**E03-S01 — Station administration API**

> As an admin, I want to create, update, and deactivate stations, so that the network reflects real, bookable places.

`P0` · **5 pts** · Ready · Epic E-03 · **Repo:** `server`
**AC/rules:** AC-8.1, AC-8.4; FR-31; BR-S-07; API §9.1–9.2. **Depends on:** E02-S06.

---

**E03-S02 — Public active-station listing API**

> As a guest, I want to list active stations, so that I can choose valid origin and destination points.

`P0` · **2 pts** · Ready · Epic E-03 · **Repo:** `server`
**AC/rules:** FR-1; AC-8.1; API §3.1. **Depends on:** E03-S01.

---

**E03-S03 — Train create and list API**

> As an operator, I want to register and list trains with a fixed 100-seat capacity, so that dated trips can be scheduled.

`P0` · **3 pts** · Ready · Epic E-03 · **Repo:** `server`
**AC/rules:** AC-7.2; FR-28; BR-S-09, BR-S-10; API §8.1–8.2. **Depends on:** E02-S06.

---

**E03-S04 — Immutable route-version API with stop validation**

> As an operator, I want to create an immutable route version with ordered stops and strictly increasing offsets, so that schedules are internally consistent.

`P0` · **5 pts** · Ready · Epic E-03 · **Repo:** `server`
**AC/rules:** AC-7.2; FR-28; BR-S-01–BR-S-06; invariants I-10, I-11, I-18; API §8.3. **Depends on:** E03-S01, E03-S03.

---

**E03-S05 — Trip creation with atomic 100-seat materialization**

> As an operator, I want to schedule a trip that atomically materializes its 100 seats, so that passengers can book a specific service date.

`P0` · **8 pts** · **Blocked (D-01, D-19)** · Epic E-03 · **Repo:** `server`
**AC/rules:** AC-7.1, AC-7.3; FR-29; BR-S-08, BR-S-09, BR-S-11; invariant I-02; API §8.4. **Depends on:** E03-S04, E01-S04.
**Note:** the seat document shape is unresolved. This is an accepted 8 — see §7 for why it is not split.

---

**E03-S06 — Operator train and route management UI**

> As an operator, I want screens to manage trains and routes, so that I can set up services without calling the API directly.

`P0` · **5 pts** · Ready · Epic E-03 · **Repo:** `client`
**AC/rules:** FR-28; NFR-10, NFR-11. **Depends on:** E03-S03, E03-S04.

---

**E03-S07 — Operator trip scheduling UI**

> As an operator, I want a trip scheduling screen with fare and departure inputs, so that I can publish new trips for a service date.

`P0` · **5 pts** · Ready · Epic E-03 · **Repo:** `client`
**AC/rules:** FR-29; AC-7.1; NFR-11. **Depends on:** E03-S05.

---

**E03-S08 — Admin station management UI**

> As an admin, I want a station management screen, so that I can maintain station data and deactivate retired stops.

`P0` · **3 pts** · Ready · Epic E-03 · **Repo:** `client`
**AC/rules:** FR-31; AC-8.4; NFR-10. **Depends on:** E03-S01.

---

### Epic E-04 — Search & Trip Discovery

Business value: the passenger entry point; converts inventory into demand and makes availability and price obvious. Traces to FR-1–FR-4 and NFR-7, NFR-10, NFR-11.

---

**E04-S01 — Trip search matching, ordering and input validation**

> As a guest, I want to search trips by origin, destination, and date with clear validation, so that I can find a train that actually serves my journey.

`P0` · **5 pts** · Ready\* (D-06) · Epic E-04 · **Repo:** `server`
**AC/rules:** AC-1.1–AC-1.4; FR-1, FR-2; BR-S-14–BR-S-19; API §3.2. **Depends on:** E03-S05.
**Note:** the "not departed" cutoff basis is unresolved (U-01). Isolate the cutoff predicate; do not hard-code one interpretation.

---

**E04-S02 — Availability projection for search results**

> As a guest, I want search results to show a trustworthy availability count, so that I do not choose a trip I cannot book.

`P0` · **5 pts** · **Blocked (D-01)** · Epic E-04 · **Repo:** `server`
**AC/rules:** FR-2, FR-3; BR-A-05–BR-A-08; API §3.2 `availableSeats`. **Depends on:** E04-S01, E01-S04.

---

**E04-S03 — Sort search results by departure or fare**

> As a guest, I want to sort results by departure time or fare, so that I can match my schedule or budget.

`P1` · **2 pts** · P1 · Epic E-04 · **Repo:** `server`
**AC/rules:** FR-4; API §3.2 `sort`. **Depends on:** E04-S01.

---

**E04-S04 — Trip details and stop-timetable API**

> As a guest, I want a trip details view with the full stop timetable, so that I can confirm intermediate times before booking.

`P0` · **3 pts** · Ready · Epic E-04 · **Repo:** `server`
**AC/rules:** FR-3; API §3.3. **Depends on:** E04-S01.

---

**E04-S05 — Search UI with URL state, validation and empty state**

> As a guest, I want a search page with URL-driven filters, validation messages, and an empty state, so that I can search and share results.

`P0` · **5 pts** · Ready · Epic E-04 · **Repo:** `client`
**AC/rules:** AC-1.1–AC-1.4; NFR-10, NFR-11; `SYSTEM_ARCHITECTURE.md §4.3`. **Depends on:** E04-S01, E04-S02.

---

**E04-S06 — Trip details page**

> As a guest, I want a trip details page, so that I can inspect the schedule before selecting seats.

`P0` · **3 pts** · Ready · Epic E-04 · **Repo:** `client`
**AC/rules:** FR-3; NFR-11. **Depends on:** E04-S04.

---

**E04-S07 — Segment seat-map availability API**

> As a passenger, I want a seat map that reflects held and booked seats for my segment, so that I only choose seats I can actually get.

`P0` · **5 pts** · **Blocked (D-01)** · Epic E-04 · **Repo:** `server`
**AC/rules:** AC-3.1, AC-3.2; BR-A-06, BR-A-08; API §4.1. **Depends on:** E04-S02.

---

**E04-S08 — Accessible interactive seat map**

> As a passenger, I want an accessible interactive seat map, so that I can choose seats by mouse, touch, or keyboard.

`P0` · **5 pts** · Ready\* (D-01) · Epic E-04 · **Repo:** `client`
**AC/rules:** AC-3.1, AC-3.2; NFR-10, NFR-11; `CODING_STANDARDS.md §8`. **Depends on:** E04-S07.

---

### Epic E-05 — Seat Selection, Holds & Expiry

Business value: prevents overselling and temporary seat lock-up; the highest correctness risk in the product. Traces to FR-10–FR-12, FR-17; NFR-1, NFR-2.

---

**E05-S01 — Atomic multi-seat claim on hold creation**

> As a verified passenger, I want all my selected seats held together or not at all, so that I never end up with a partial reservation.

`P0` · **5 pts** · **Blocked (D-01)** · Epic E-05 · **Repo:** `server`
**AC/rules:** AC-3.3, AC-3.5; FR-12; BR-H-02–BR-H-04; NFR-1, NFR-2; API §5.1. **Depends on:** E04-S07, E01-S04.
**Note:** no limit on concurrent holds across trips may be added until U-04/D-08 is approved; the lean (one active hold) is not authority.

---

**E05-S02 — Idempotent hold creation and conflict contract**

> As a passenger, I want a repeated hold submission to return the same booking, so that a double-click or a second tab does not duplicate my reservation.

`P0` · **3 pts** · **Blocked (D-01)** · Epic E-05 · **Repo:** `server`
**AC/rules:** PRD §9 E-10; FR-22; API §5.1 `Idempotency-Key`; DB idempotency index. **Depends on:** E05-S01.

---

**E05-S03 — Auto-assign lowest available seats**

> As a passenger, I want the system to auto-assign the lowest available seats, so that I can book quickly without choosing each seat.

`P0` · **3 pts** · **Blocked (D-01, D-17)** · Epic E-05 · **Repo:** `server`
**AC/rules:** FR-11; BR-A-12 (assumption A-08). **Depends on:** E05-S01.
**Note:** the approved API requires an explicit `seatNumbers` array and exposes no auto-assign flag. The contract needs approval before implementation.

---

**E05-S04 — Hold countdown and expiry UX**

> As a passenger, I want a live countdown of my hold, so that I know how long I have to complete checkout before seats are released.

`P0` · **5 pts** · Ready\* (D-01) · Epic E-05 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** AC-3.3, AC-3.4; FR-12; NFR-11; `SYSTEM_ARCHITECTURE.md §4.3`. **Depends on:** E05-S01.

---

**E05-S05 — Hold-expiry sweeper job**

> As the platform, I want expired holds released by a scheduled sweeper, so that abandoned checkouts return seats to inventory.

`P0` · **3 pts** · **Blocked (D-01)** · Epic E-05 · **Repo:** `server`
**AC/rules:** FR-17; AC-3.4; BR-H-07, BR-H-10; `SYSTEM_ARCHITECTURE.md §10`. **Depends on:** E05-S01.

---

**E05-S06 — Timestamp-authoritative expiry in availability and claim queries**

> As the platform, I want expiry enforced by timestamp in every availability and claim query, so that correctness does not depend on the sweeper having run.

`P0` · **3 pts** · **Blocked (D-01)** · Epic E-05 · **Repo:** `server`
**AC/rules:** BR-H-11 (assumption A-10); AC-3.4; `CODING_STANDARDS.md §5`. **Depends on:** E05-S01.

---

**E05-S07 — Explicit hold release**

> As a passenger, I want to release my hold explicitly, so that seats return immediately when I abandon checkout.

`P0` · **2 pts** · **Blocked (D-07)** · Epic E-05 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** BR-H-12 (assumption A-14); API §5.6; U-05. **Depends on:** E05-S01.
**Note:** business rules lean "expiry only"; the API specification defines `DELETE /bookings/:id/hold`. These must be reconciled.

---

**E05-S08 — Last-seat concurrency and expiry test suite**

> As the delivery team, I want automated last-seat contention and expiry tests, so that overselling cannot regress.

`P0` · **3 pts** · **Blocked (D-01)** · Epic E-05 · **Repo:** `server`
**AC/rules:** AC-3.2, AC-3.4; NFR-1, NFR-2; release criterion 2. **Depends on:** E05-S01, E05-S05, E05-S06.

---

### Epic E-06 — Passenger Details & Checkout Pricing

Business value: captures the traveller manifest and guarantees displayed price equals charged price. Traces to FR-13, FR-15; AC-4.1–AC-4.3.

---

**E06-S01 — Passenger details API with count and seat validation**

> As a passenger, I want to enter one traveller record per held seat with validation, so that the manifest is complete and correct.

`P0` · **5 pts** · Ready\* (D-12) · Epic E-06 · **Repo:** `server`
**AC/rules:** AC-4.1, AC-4.2; FR-13; BR-A-11; API §5.2. **Depends on:** E05-S01.
**Note:** allowed `gender` values are unresolved (DB-10); the API example lists `male`, `female`, `other`. Do not enforce an enum until approved.

---

**E06-S02 — Server-authoritative total calculation**

> As a passenger, I want the total calculated and locked by the server, so that the price I see is the price I am charged.

`P0` · **2 pts** · Ready · Epic E-06 · **Repo:** `server`
**AC/rules:** AC-4.3; FR-15; BR-B-07; `CODING_STANDARDS.md §3`. **Depends on:** E06-S01.
**Note:** the fare is copied at hold creation per assumption A-12; whether a mid-hold fare change is permitted is unresolved (U-02/D-11). The server must recalculate from the locked record, never from client input.

---

**E06-S03 — Checkout passenger form**

> As a passenger, I want a checkout form with field-level errors, so that I can correct mistakes without losing my hold.

`P0` · **5 pts** · Ready · Epic E-06 · **Repo:** `client`
**AC/rules:** AC-4.1–AC-4.3; NFR-10, NFR-11. **Depends on:** E06-S01, E06-S02.

---

**E06-S04 — Checkout summary and payment launch UI**

> As a passenger, I want a checkout summary showing seats, fare, and total before I pay, so that I can confirm the purchase confidently.

`P0` · **3 pts** · Ready\* (D-01) · Epic E-06 · **Repo:** `client`
**AC/rules:** AC-4.3, AC-5.1; FR-15; NFR-11. **Depends on:** E06-S03, E07-S02.

---

### Epic E-07 — Payments & Booking Confirmation

Business value: converts holds into revenue and tickets without double-charging or double-confirming. Traces to FR-16, FR-20–FR-23; NFR-1–NFR-3.

---

**E07-S01 — Payment gateway port and SSLCommerz adapter**

> As the booking module, I want a payment gateway port with an SSLCommerz adapter, so that payment logic is isolated, typed, and testable.

`P0` · **5 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** FR-20; BR-P-01; AD-08; `SYSTEM_ARCHITECTURE.md §9.1`; `TECH_STACK.md §2.8`. **Depends on:** E01-S05.

---

**E07-S02 — Idempotent checkout-session initiation endpoint**

> As a passenger, I want to start a hosted SSLCommerz checkout for my held booking, so that I can pay without card data touching the platform.

`P0` · **3 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** FR-20, FR-22; API §6.1; BR-P-07. **Depends on:** E07-S01, E06-S02.

---

**E07-S03 — SSLCommerz validation-API verification**

> As the platform, I want every success signal verified against the SSLCommerz Validation API, so that a forged or replayed client response can never confirm a booking.

`P0` · **5 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.1, AC-5.3; FR-21; BR-P-02, BR-P-05a, BR-P-06. **Depends on:** E07-S01.

---

**E07-S04 — Success, fail and cancel return routes**

> As a passenger, I want the gateway return routes to resolve success, failure, and cancellation predictably, so that I land on the right screen.

`P0` · **3 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.1, AC-5.2; API §6.2–6.4. **Depends on:** E07-S03.

---

**E07-S05 — Replay-safe IPN webhook**

> As SSLCommerz, I want a replay-safe IPN endpoint, so that asynchronous notifications confirm a booking exactly once.

`P0` · **5 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.3; FR-22; BR-P-04, BR-P-05, BR-P-05a; API §6.5. **Depends on:** E07-S03.

---

**E07-S06 — Atomic booking confirmation transaction**

> As a passenger, I want a successful payment to atomically confirm my booking, book my seats, issue a PNR, and queue my email, so that I never hold an inconsistent ticket.

`P0` · **8 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.1; FR-16; NFR-3; BR-B-09, BR-B-10; invariants I-06, I-07, I-15; `SYSTEM_ARCHITECTURE.md §9.3`. **Depends on:** E07-S05, E05-S01, E08-S01, E09-S01, E11-S03.
**Note:** accepted at 8; atomicity makes further splitting unsafe — see §7.

---

**E07-S07 — Payment decline and hold-release handling**

> As a passenger, I want a definitive payment decline to fail the booking and release seats, so that I can try again with a new hold.

`P0` · **3 pts** · **Blocked (D-04)** · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.2; FR-17; BR-P-09; C-01 / U-08. **Depends on:** E07-S04, E07-S05.
**Note:** a distinct transient-error path (keep pending and allow retry) must be decided before coding.

---

**E07-S08 — Payment reconciliation job**

> As the platform, I want pending gateway outcomes reconciled on a schedule, so that an unknown result never becomes a silent loss.

`P0` · **5 pts** · Ready\* (D-02) · Epic E-07 · **Repo:** `server`
**AC/rules:** PRD §9 E-16; BR-P-10; `SYSTEM_ARCHITECTURE.md §10`. **Depends on:** E07-S03, E07-S05.
**Note:** reconciliation may detect a late success, whose disposition is blocked (D-02). The job must record, never auto-confirm.

---

**E07-S09 — Late payment success after hold expiry**

> As a passenger whose payment succeeded after hold expiry, I want a defined and safe outcome, so that I am not charged without a seat or refund.

`P0` · **5 pts** · **Blocked (D-02)** · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.4; BR-P-11; U-07 / C-05; launch blocker. **Depends on:** E07-S06, E07-S08.
**Note:** provisional estimate. The approved recovery path does not exist; the architecture and database documents propose "record, do not auto-confirm, flag for manual review", which conflicts with "no refunds".

---

**E07-S10 — Admin refund initiation**

> As an admin, I want to initiate a gateway refund for a successful payment, so that duplicate or late charges can be remediated operationally.

`P0` · **5 pts** · **Blocked (D-03; scope approval required)** · Epic E-07 · **Repo:** `server`
**AC/rules:** API §7.1; C-02. **Depends on:** E07-S03.
**Note:** `PRD §6.2` excludes refunds entirely; `API_SPECIFICATION.md §7` defines this endpoint. Scope expansion requires explicit approval.

---

**E07-S11 — Admin remediation and refund listing**

> As an admin, I want to list refunds and flagged remediation cases, so that unresolved money issues are visible and tracked.

`P0` · **3 pts** · **Blocked (D-03; scope approval required)** · Epic E-07 · **Repo:** `server`
**AC/rules:** API §7.2; C-02. **Depends on:** E07-S10.

---

**E07-S12 — Duplicate-callback and idempotency test suite**

> As the delivery team, I want automated duplicate-callback and amount-mismatch tests, so that idempotency and price integrity cannot regress.

`P0` · **3 pts** · Ready · Epic E-07 · **Repo:** `server`
**AC/rules:** AC-5.3; release criterion 3; BR-P-05, BR-P-06. **Depends on:** E07-S05, E07-S06.

---

**E07-S13 — Client payment redirect and confirmation handling**

> As a passenger, I want the browser to return to a clear confirmation or failure screen after payment, so that I know the outcome without guessing.

`P0` · **3 pts** · Ready\* (D-02) · Epic E-07 · **Repo:** `client`
**AC/rules:** AC-5.1, AC-5.4; NFR-11. **Depends on:** E07-S04, E08-S04.
**Note:** the late-success message depends on D-02; show only server-reported state, never infer success from the redirect.

---

### Epic E-08 — PNR, Tickets & Booking History

Business value: gives the passenger proof of travel and the visible outcome of payment. Traces to FR-16, FR-18, FR-19.

---

**E08-S01 — PNR generation with uniqueness retry**

> As the platform, I want a unique, server-generated PNR with collision retry, so that every confirmed booking has a stable, non-guessable reference.

`P0` · **3 pts** · Ready\* (D-09) · Epic E-08 · **Repo:** `server`
**AC/rules:** AC-5.1; FR-16; BR-B-11; invariant I-13; DB-07. **Depends on:** E01-S04.
**Note:** documents disagree on 6–8 vs 8 characters; retry logic is independent of length.

---

**E08-S02 — Passenger booking list API**

> As a passenger, I want to list my own bookings with status and trip summary, so that I can track upcoming and past travel.

`P0` · **3 pts** · Ready · Epic E-08 · **Repo:** `server`
**AC/rules:** AC-6.1, AC-6.3; FR-18; API §5.3. **Depends on:** E02-S06, E07-S06.

---

**E08-S03 — Booking detail by ID and PNR with ownership checks**

> As a passenger, I want to open a booking by ID or PNR with owner-only access, so that my travel details stay private.

`P0` · **5 pts** · Ready · Epic E-08 · **Repo:** `server`
**AC/rules:** AC-5.5, AC-6.2; FR-18, FR-19; BR-R-03; API §5.4–5.5. **Depends on:** E08-S02.

---

**E08-S04 — My-bookings UI with status states**

> As a passenger, I want a My bookings screen with clear confirmed, failed, and expired states, so that I understand what I have purchased.

`P0` · **5 pts** · Ready · Epic E-08 · **Repo:** `client`
**AC/rules:** AC-5.5, AC-6.1, AC-6.3; NFR-10. **Depends on:** E08-S02.

---

**E08-S05 — Ticket page by PNR**

> As a passenger, I want a ticket page by PNR after signing in, so that I can show my ticket when travelling.

`P1` · **3 pts** · P1 · Epic E-08 · **Repo:** `client`
**AC/rules:** FR-19; NFR-11. **Depends on:** E08-S03.

---

**E08-S06 — Booking authorization negative-test suite**

> As the delivery team, I want automated negative authorization tests for booking access, so that one passenger can never read another passenger's booking.

`P0` · **2 pts** · Ready · Epic E-08 · **Repo:** `server`
**AC/rules:** AC-6.2, AC-8.3; BR-R-03; release criterion 5. **Depends on:** E08-S03.

---

### Epic E-09 — Transactional Email

Business value: delivers the ticket and verifies identity; email failure must never lose a paid booking. Traces to FR-24–FR-27 and NFR-9.

---

**E09-S01 — Email outbox, provider port and Resend adapter**

> As the platform, I want a durable email outbox behind a provider port, so that email delivery can never roll back a confirmed booking.

`P0` · **5 pts** · Ready\* (D-22) · Epic E-09 · **Repo:** `server`
**AC/rules:** FR-26; BR-E-05; AD-09; `SYSTEM_ARCHITECTURE.md §5.1`. **Depends on:** E01-S03.
**Note:** the provider is only a lean (Resend, U-ARCH-04). The port is stable; the adapter choice needs approval before it is final.

---

**E09-S02 — Idempotent dispatcher with retry and backoff**

> As the platform, I want a dispatcher that claims, sends, and retries emails idempotently, so that transient provider failures recover automatically.

`P0` · **5 pts** · Ready · Epic E-09 · **Repo:** `server`
**AC/rules:** FR-26; AC-5.6; BR-E-06; `SYSTEM_ARCHITECTURE.md §10`. **Depends on:** E09-S01.

---

**E09-S03 — Verification email template and trigger**

> As a new user, I want a verification email with a time-limited link, so that I can activate my account and start booking.

`P0` · **3 pts** · Ready · Epic E-09 · **Repo:** `server`
**AC/rules:** AC-2.1; FR-24; BR-E-01, BR-E-03. **Depends on:** E09-S01, E02-S02.

---

**E09-S04 — Booking confirmation email**

> As a passenger, I want a confirmation email with PNR, trip, passengers, seats, and amount, so that I have my ticket even without logging in.

`P0` · **3 pts** · Ready · Epic E-09 · **Repo:** `server`
**AC/rules:** AC-5.1; FR-25; BR-E-04, BR-E-08. **Depends on:** E09-S01, E07-S06.

---

**E09-S05 — Bounce and undeliverable-address handling**

> As the platform, I want bounced verification addresses marked undeliverable, so that accounts that cannot receive mail cannot book.

`P0` · **5 pts** · **Blocked (D-15)** · Epic E-09 · **Repo:** `server`
**AC/rules:** PRD §9 E-21; BR-E-07. **Depends on:** E09-S02, E02-S03.
**Note:** no provider webhook contract, data field, or acceptance criteria exist. The provider itself is only a lean (U-ARCH-04).

---

**E09-S06 — Email-failure isolation test**

> As the delivery team, I want a test proving email failure does not change booking state, so that paid tickets are never lost to a mail outage.

`P0` · **2 pts** · Ready · Epic E-09 · **Repo:** `server`
**AC/rules:** AC-5.6; BR-E-05; release criterion 4. **Depends on:** E09-S02, E09-S04.

---

### Epic E-10 — Operator & Admin Oversight

Business value: operators can run services and admins can support passengers. Traces to FR-30, FR-33, FR-34.

---

**E10-S01 — Trip occupancy breakdown API**

> As an operator, I want per-segment occupancy for a trip, so that I can see where capacity is being used.

`P0` · **5 pts** · **Blocked (D-01)** · Epic E-10 · **Repo:** `server`
**AC/rules:** AC-7.3; FR-29, FR-30; API §8.5. **Depends on:** E03-S05.

---

**E10-S02 — Trip booking manifest API**

> As an operator, I want the passenger manifest for a trip, so that I can operate the service and assist travellers.

`P0` · **3 pts** · Ready · Epic E-10 · **Repo:** `server`
**AC/rules:** FR-30; AC-7.4; BR-R-14; API §8.6. **Depends on:** E07-S06, E02-S06.

---

**E10-S03 — Operator occupancy and manifest UI**

> As an operator, I want occupancy and manifest screens, so that I do not need API tooling to run a trip.

`P0` · **5 pts** · **Blocked (D-01)** · Epic E-10 · **Repo:** `client`
**AC/rules:** AC-7.3; NFR-10, NFR-11. **Depends on:** E10-S01, E10-S02.

---

**E10-S04 — Admin global booking search**

> As an admin, I want to search bookings by PNR or email, so that I can resolve passenger support requests.

`P1` · **3 pts** · P1 · Epic E-10 · **Repo:** `server`
**AC/rules:** FR-34; API §9.5. **Depends on:** E08-S03.

---

**E10-S05 — Trip deactivation with confirmed-booking guard**

> As an admin, I want to deactivate a trip only when no confirmed bookings exist, so that I never strand paid passengers.

`P1` · **3 pts** · **Blocked (D-05, D-18)** · Epic E-10 · **Repo:** `server`
**AC/rules:** FR-33; D14; C-03; `SYSTEM_ARCHITECTURE.md` U-ARCH-12. **Depends on:** E07-S06.
**Note:** no trip-deactivation endpoint is defined in the API contract, and the no-refund constraint makes the failure mode severe.

---

### Epic E-11 — Security, Audit & Observability

Business value: protects passengers, money, and operator data and provides the evidence trail for operations. Traces to NFR-4–NFR-6, D13, AD-11.

---

**E11-S01 — Rate limiting on auth, hold and payment routes**

> As the platform, I want rate limits on authentication, hold, and payment routes, so that brute force and inventory abuse are bounded.

`P0` · **3 pts** · Ready · Epic E-11 · **Repo:** `server`
**AC/rules:** NFR-4; `SYSTEM_ARCHITECTURE.md §14`; U-ARCH-07. **Depends on:** E02-S04, E05-S01, E07-S02.

---

**E11-S02 — CORS, security headers and cookie hardening**

> As the platform, I want restrictive CORS, security headers, and hardened cookies, so that browser sessions cannot be hijacked or framed.

`P0` · **2 pts** · Ready · Epic E-11 · **Repo:** `server`
**AC/rules:** NFR-4, NFR-6; `SYSTEM_ARCHITECTURE.md §14`. **Depends on:** E01-S05, E02-S01.

---

**E11-S03 — Audit-event emission in business transactions**

> As an auditor, I want booking, payment, role, and inventory changes written to append-only audit events in the same transaction, so that significant actions are traceable.

`P0` · **5 pts** · Ready · Epic E-11 · **Repo:** `server`
**AC/rules:** D13; AD-11; BR audit scope; `SYSTEM_ARCHITECTURE.md §11.2`; `CODING_STANDARDS.md §7`. **Depends on:** E01-S03.

---

**E11-S04 — Audit immutability and admin audit query**

> As an admin, I want a read-only audit trail query, so that I can investigate changes without being able to alter the record.

`P1` · **3 pts** · P1 · Epic E-11 · **Repo:** `server`
**AC/rules:** API §9.6; DB-13; D13. **Depends on:** E11-S03.

---

**E11-S05 — PII redaction verification**

> As the platform, I want automated proof that PII and secrets never reach logs or error responses, so that privacy defects are caught before release.

`P0` · **2 pts** · Ready · Epic E-11 · **Repo:** `server`
**AC/rules:** NFR-5; PRD §9 E-28; `CODING_STANDARDS.md §7`. **Depends on:** E01-S06, E01-S05.

---

**E11-S06 — Minimum metrics signals**

> As an operator, I want the minimum metrics for error rate, latency, seat conflicts, payments, and email queue depth, so that incidents are visible.

`P1` · **3 pts** · P1 · Epic E-11 · **Repo:** `server`
**AC/rules:** `SYSTEM_ARCHITECTURE.md §11.3`; U-ARCH-08. **Depends on:** E01-S06.

---

**E11-S07 — Secrets scanning in CI**

> As the delivery team, I want secret scanning in CI, so that credentials cannot be committed to either repository.

`P0` · **1 pt** · Ready · Epic E-11 · **Repo:** `server` + `client` (CI)
**AC/rules:** NFR-6; release criterion 7. **Depends on:** E01-S08.

---

### Epic E-12 — Accessibility, Responsive UX & End-to-End Quality

Business value: makes the product usable by keyboard and small-screen users and proves the integrated flow. Traces to NFR-10, NFR-11 and release criterion 6.

---

**E12-S01 — Automated WCAG 2.1 AA checks on core flows**

> As a passenger with assistive technology, I want core flows to pass WCAG 2.1 AA checks, so that I can search, select seats, and pay independently.

`P0` · **5 pts** · Ready · Epic E-12 · **Repo:** `client`
**AC/rules:** NFR-10; release criterion 6; `CODING_STANDARDS.md §8`; `TECH_STACK.md §2.9`. **Depends on:** E04-S05, E05-S04, E06-S03, E08-S04.

---

**E12-S02 — 360px responsive verification**

> As a mobile passenger, I want search and checkout to work at 360px width, so that I can book from a small phone.

`P0` · **3 pts** · Ready · Epic E-12 · **Repo:** `client`
**AC/rules:** NFR-11. **Depends on:** E04-S05, E06-S03.

---

**E12-S03 — End-to-end booking happy path against sandbox**

> As the delivery team, I want an end-to-end booking test against the SSLCommerz sandbox, so that the whole purchase path is proven before launch.

`P0` · **8 pts** · Ready\* (D-02) · Epic E-12 · **Repo:** `server` + `client` (coordinated)
**AC/rules:** release criteria 1, 3, 4; AC-5.1, AC-5.3; NFR-1. **Depends on:** E07-S06, E08-S04, E09-S04.
**Note:** late-payment assertions wait for D-02. Sandbox flakiness must be handled with deterministic fixtures.

---

**E12-S04 — Keyboard-only seat-selection verification**

> As a keyboard-only passenger, I want to select seats without a mouse, so that the seat map is fully operable.

`P0` · **2 pts** · Ready · Epic E-12 · **Repo:** `client`
**AC/rules:** NFR-10; `CODING_STANDARDS.md §8`. **Depends on:** E04-S08.

---

## 5. Stories requiring coordinated client and server changes

Most stories are deliberately split along the repository boundary so they can be delivered independently. These six are single stories whose definition of done spans both repositories:

| Story | Why it must be coordinated | Contract artifact |
|---|---|---|
| E01-S01 | Scaffolds both workspaces and shared conventions | TypeScript/lint configs |
| E02-S03 | Verification token is consumed by the API and presented by the verify page | `GET/POST /api/auth/verify-email` |
| E02-S09 | Reset request/response and the reset form share token semantics | `/api/auth/forget-password`, `/reset-password` |
| E05-S04 | Server provides `holdExpiresAt`; client renders the synchronized countdown and expiry state | `POST /api/v1/bookings` response |
| E05-S07 | Release endpoint and the UI control must agree on allowed states and result | `DELETE /api/v1/bookings/:id/hold` |
| E12-S03 | E2E test drives the real UI through the real API and sandbox | Full contract |

Two further stories name both repositories without a shared runtime contract: **E01-S08** (CI pipeline) and **E11-S07** (secrets scanning). They are configuration-only, need no contract negotiation, and are not counted as coordinated feature stories.

**Coordination rule:** agree the request/response shape and error codes in the API specification before either side starts; merge behind a compatible contract; both sides must pass the same contract test.

---

## 6. Dependency map and recommended delivery sequence

### 6.1 Critical chain

```
E01-S01/02/03/05/07/08
        │
        ├──▶ E02-S01 ─▶ E02-S02/S03/S04 ─▶ E02-S06 ─▶ E02-S07
        │                                   │
        ├──▶ E03-S03 ─▶ E03-S04 ─▶ E03-S05 ─┴─▶ E04-S01 ─▶ E04-S02 ─▶ E04-S07
        │                                              │              │
        │                                              └──▶ E04-S05   └──▶ E05-S01
        │                                                                  │
        │                                       E05-S02/S05/S06 ◀──────────┤
        │                                                                  ▼
        ├──▶ E09-S01 ─▶ E09-S02                              E06-S01 ─▶ E06-S02
        │                                                             │
        │                                                             ▼
        │                                              E07-S01 ─▶ E07-S02
        │                                                             │
        │                                       E07-S03 ─▶ E07-S04/S05 ─▶ E07-S06
        │                                                                  │
        │                                            E08-S01 ◀─────────────┤
        │                                            E09-S04 ◀─────────────┤
        │                                            E11-S03 ◀─────────────┘
        ▼
   E08-S02 ─▶ E08-S03 ─▶ E08-S04/S05
```

### 6.2 Phase plan

| Phase | Content | Exit condition |
|---|---|---|
| **Gate 0** | E01-S12, E01-S13; close D-01–D-06 | Decisions recorded and approved; no code |
| **Phase 1** | E-01 (except S04); pull forward E09-S01 (email outbox) and E11-S03 (audit emission), both needed by later stories | CI green on an empty service; health probes pass; outbox and audit services exist |
| **Phase 2** | E-02; E-03-S01–S04, S06, S08 | An operator can create a train and valid route; auth and role boundaries pass tests |
| **Phase 3** | E-03-S05, S07; E-04; E-05 | A guest can search, see seats, and hold them atomically |
| **Phase 4** | E-06; E-08-S01 (PNR generation); E-07; E-09-S02–S06 | A sandbox payment confirms exactly one booking and queues one email |
| **Phase 5** | E-08-S02–S06; E-10 | Booking history, ticket, occupancy, and manifest are usable |
| **Phase 6** | Remaining E-11; E-12 | Release criteria 1–8 pass |

E-11-S01/S02/S05/S07 and E-12-S02/S04 can start as soon as their prerequisites exist; do not defer all hardening to Phase 6. E09-S01 and E11-S03 are listed in Phase 1 because E02-S02 and E07-S06 depend on them; building them in Phase 4 would create a dependency cycle in the plan.

### 6.3 Parallel work streams

| Stream | Stories | Can start after |
|---|---|---|
| Payments | E07-S01, S03, S05, S12 | E01, E06-S02 |
| Email | E09-S01, S02, S03 | E01; S03 also needs E02-S02 |
| Quality | E11-S01, S02, S05, S07 | E01–E02 |
| Frontend shell | E04-S05, E06-S03 | E04-S01, E06-S01 |

---

## 7. Sizing analysis and split log

### 7.1 Oversized candidates that were split

Candidates below were originally estimated at 13 as unsized blocks. Splitting exposed hidden work, so the child totals are larger than 13; that is the intended outcome of splitting, not an estimation error. Each child is independently deliverable at 8 points or fewer.

| Original candidate | Est. | Split into | Reason |
|---|---:|---|---|
| Platform foundation and infrastructure | 13 | E01-S01 … E01-S07 | Mixed tooling, DB, HTTP, logging, and tests; each has a distinct failure mode |
| Authentication end to end | 13 | E02-S01 … E02-S05 | Identity provider, registration, verification, sessions, and UI are independently verifiable |
| Operator inventory console | 13 | E03-S03 … E03-S07 | Train, route, trip, and two UIs; route validation and seat materialization carry different risk |
| Search and seat discovery | 13 | E04-S01, S02, S05, S07, S08 | Matching, availability, UI, and seat map have separate contracts |
| Hold and checkout flow | 13 | E05-S01, S02, S04, E06-S01, S03 | Atomic claim, idempotency, timer, manifest, and form are separable |
| Payment confirmation end to end | 13 | E07-S03, S05, S06 | Validation, webhook, and the confirmation transaction each need focused tests |
| Booking history and ticket | 13 | E08-S01 … E08-S05 | PNR, list, detail, and UI are independently shippable |
| Email pipeline | 13 | E09-S01, S02, S04 | Outbox, dispatcher, and template/trigger have different failure modes |

### 7.2 Remaining 8-point stories (accepted, deliberately not split)

| Story | Why 8 and why not split |
|---|---|
| **E03-S05** Trip creation + 100 seats | Atomic by definition. Splitting trip creation from seat materialization would allow a searchable trip with no seats — an observable, invalid state. Build test-first with a seeded route. |
| **E07-S06** Atomic confirmation | Writes payment, booking, seats, PNR, email outbox, and audit in one transaction (NFR-3). Any split breaks all-or-nothing semantics and creates a charged passenger without a ticket. Build test-first; pair review mandatory. |
| **E12-S03** End-to-end happy path | The value is the integrated path; splitting by page would not prove payment-to-ticket. Timebox and use deterministic fixtures. |

### 7.3 Estimation confidence

| Confidence | Stories | Note |
|---|---|---|
| High | All 1–3 point stories | Well-understood CRUD/config/UI work |
| Medium | 5-point stories | External contracts or multi-layer wiring |
| Low | E03-S05, E07-S06, E07-S08, E07-S09, E12-S03 | Transactional/integration/undecided behavior; re-estimate after design spike |

The total is **354 relative points**, not a schedule. Do not commit dates until velocity is measured over at least two sprints.

---

## 8. Technical enablers

These are not user-facing capabilities but are required for correct, safe delivery. They are scheduled as stories, not hidden inside feature estimates.

| Enabler | Stories | Why it is needed |
|---|---|---|
| Workspace and type safety | E01-S01 | Prevents cross-repo type drift and `any` leakage |
| Validated configuration | E01-S02 | NFR-6; fail-fast on missing secrets |
| Transaction infrastructure | E01-S03 | NFR-1–NFR-3; every booking/payment operation depends on it |
| Schema/index/validator setup | E01-S04 | Invariants must be enforced by the database, not only by code |
| Error envelope and validation | E01-S05 | Stable client contract; safe errors |
| Structured logging and redaction | E01-S06 | NFR-5; incident response without PII exposure |
| Test harness | E01-S07 | Concurrency and transactions are untestable without a replica set |
| CI | E01-S08 | Regression prevention; release criterion 8 |
| Health probes and deploy config | E01-S09 | Operability; NFR-13 |
| Admin bootstrap | E01-S10 | No self-service role escalation |
| Authentication and RBAC | E02-S01, E02-S06 | NFR-4; all protected actions |
| Audit trail | E11-S03 | D13; investigation and accountability |
| Rate limiting and headers | E11-S01, E11-S02 | Abuse resistance and browser security |
| OpenAPI generation | E01-S11 (P1) | Prevents contract drift |
| Secrets scanning | E11-S07 | Release criterion 7 |
| Documentation reconciliation | E01-S12, E01-S13 | Prevents implementing contradictory requirements |

---

## 9. Backlog quality

### 9.1 Independence and cohesion

- **82 of 92 stories** are single-repository and independently deliverable; **2 more** are documentation-only (E01-S12, E01-S13).
- **6 stories** are explicitly coordinated across `client/` and `server/` with a shared contract (§5). They are unavoidable because the contract is the deliverable.
- **2 further stories** touch both repositories as CI configuration only (E01-S08, E11-S07); they have no shared runtime contract and no coordination risk.
- **20 stories** are blocked by an unresolved decision rather than by code. Blocking is explicit; no story silently assumes an answer.
- Some dependencies are intrinsic, not accidental: a booking cannot exist before a trip; a confirmation cannot exist before a verified payment. These are documented in §6 rather than forced apart.
- No story spans two epics. Where a capability needs work from two epics, the dependency is recorded instead of duplicating scope.

### 9.2 Testability

Every story carries either acceptance criteria (AC-x.y) or documented business rules (BR-x) or explicit enablers (NFR/architecture). The following release-critical properties have dedicated test stories:

| Property | Test story |
|---|---|
| No double-booking on the last seat | E05-S08 |
| Hold expiry is timestamp-authoritative | E05-S08 |
| Duplicate callbacks confirm once | E07-S12 |
| Price integrity (charged = displayed) | E07-S12, E06-S02 |
| Email failure never changes booking state | E09-S06 |
| Passenger cannot read another's booking | E08-S06 |
| Operator cannot perform admin actions | E02-S06 (negative cases) |

### 9.3 Definition of Ready

A story may enter a sprint only when:

1. Its parent epic and repository target are confirmed.
2. Acceptance criteria or business rules are identified and unambiguous.
3. All blocking decisions are closed, or the unresolved behavior is isolated behind configuration with a recorded default.
4. Dependencies are complete or scheduled in the same sprint.
5. For 5+ points, a short design note exists (contract, data touched, failure modes).
6. The test approach is stated, including at least one negative case for protected actions.
7. UI stories name the accessibility and 360px expectations.

### 9.4 Definition of Done

1. Code follows `CODING_STANDARDS.md` (layering, strict types, Zod at boundaries).
2. Happy path and documented error paths are covered by automated tests; CI is green.
3. Server-side authorization and ownership are enforced and negatively tested.
4. No secret, PII, stack trace, or raw database error appears in responses or logs.
5. API behaviour and error codes match `API_SPECIFICATION.md`; contract changes are reflected in the spec.
6. UI works by keyboard, has visible focus, labels, and AA contrast; works at 360px.
7. Audit events are written where the action is in D13 scope.
8. No unrelated refactor is included.

### 9.5 Security work coverage

| Control | Story |
|---|---|
| Backend authentication and role checks | E02-S06 |
| Object-level ownership | E02-S06, E08-S03, E08-S06 |
| Email verification gate | E02-S03 |
| Server-authoritative amounts and statuses | E06-S02, E07-S03 |
| Validation at every boundary | E01-S05, plus each endpoint story |
| Rate limiting | E11-S01 |
| CORS, headers, secure cookies | E11-S02 |
| Secret handling and scanning | E01-S02, E11-S07 |
| PII redaction | E01-S06, E11-S05 |
| Payment data never touches the server | E07-S02 |
| Audit trail | E11-S03 |

### 9.6 Accessibility and responsive coverage

| Requirement | Story |
|---|---|
| WCAG 2.1 AA on core flows | E12-S01 |
| Keyboard-operable seat map | E12-S04, E04-S08 |
| Labels, focus, contrast in forms | E02-S05, E06-S03, E02-S08, E03-S06/S07/S08 |
| 360px layouts | E12-S02 |
| Empty/error/loading states | E04-S05, E06-S03, E08-S04 |

### 9.7 Automated testing coverage

| Layer | Tool / story | Scope |
|---|---|---|
| Unit | Vitest — E01-S07 | Domain invariants, pricing, offsets, PNR |
| Integration | Supertest + replica-set memory Mongo — E01-S07 | Endpoints, transactions, conflicts, expiry |
| Concurrency | E05-S08 | Last-seat races, duplicate holds |
| Payment idempotency | E07-S12 | Duplicate IPN/redirect, amount mismatch |
| Authorization | E02-S06, E08-S06 | 401/403/404 and ownership |
| E2E | Playwright — E12-S03 | Search → hold → details → pay → PNR → email |
| Accessibility | axe — E12-S01 | Core pages and flows |

---

## 10. Release-criteria coverage

| `PRD §11` release criterion | Covered by |
|---|---|
| 1. All P0 functional requirements demoable | All P0 stories |
| 2. No path confirms two bookings for one seat | E05-S01, E05-S08, E07-S06 |
| 3. Payment retries and duplicate callbacks idempotent | E07-S05, E07-S12 |
| 4. Confirmed booking always produces PNR + queued email | E07-S06, E08-S01, E09-S04, E09-S06 |
| 5. Authorization enforced for all roles | E02-S06, E08-S06, E11-S01 |
| 6. Core flows pass accessibility and mobile checks | E12-S01, E12-S02, E12-S04 |
| 7. No secrets in repository or client bundle | E01-S02, E11-S07 |
| 8. Deploys from a clean environment with documented variables | E01-S09, E01-S08 |

---

## 11. Unresolved decisions, conflicts, and blockers

### 11.1 Decision register

**D-01 — Seat inventory model: whole-trip vs segment-based** · **LAUNCH BLOCKER**
- **Conflict:** `BUSINESS_RULES.md` BR-A-03/BR-A-04 and U-03 state whole-trip inventory is an unresolved assumption, and `DOMAIN_MODEL.md` models a single seat status. `SYSTEM_ARCHITECTURE.md` AD-05/U-ARCH-10 and `DATABASE_DESIGN.md` DB-01 declare segment-based inventory "approved", while DB-01 itself says sign-off is needed.
- **Impact:** schema, availability, holds, occupancy, fares, and the entire booking model.
- **Blocked stories:** E01-S04, E03-S05, E04-S02, E04-S07, E05-S01, E05-S02, E05-S03, E05-S05, E05-S06, E05-S08, E10-S01, E10-S03 (53 points hard-blocked; E04-S08, E05-S04, E06-S04 are Ready\*).
- **Needed decision:** approve one model and update PRD/BR/DOMAIN/DB in the same change.

**D-02 — Payment success after hold expiry** · **LAUNCH BLOCKER**
- **Conflict:** PRD AC-5.4 requires a "defined recovery path" that does not exist. BR-P-11/U-07 and C-05 call it a blocker. Architecture U-ARCH-11 and DB-03 lean "record payment, do not auto-confirm, flag for manual review", but the MVP has no refund.
- **Impact:** charged passenger with no seat; money remediation.
- **Blocked stories:** E07-S09; E07-S08 and E07-S13 and E12-S03 are Ready\*.

**D-03 — Duplicate/late charge remediation and refunds** · **LAUNCH BLOCKER**
- **Conflict:** PRD §6.2 excludes refunds entirely; BR C-02 requires remediation; `API_SPECIFICATION.md §7` defines admin refund endpoints not present in the PRD.
- **Impact:** scope, compliance, and whether E07-S10/S11 are MVP.
- **Blocked stories:** E07-S10, E07-S11.
- **Needed decision:** approve an operational reversal procedure and whether it is a product feature.

**D-04 — Definitive decline vs transient failure** · **Gate**
- **Conflict:** FR-17 releases seats on failure; FR-22 implies retries. C-01/U-08 unresolved.
- **Blocked stories:** E07-S07.

**D-05 — Trip deactivation with confirmed bookings** · **Gate**
- **Conflict:** FR-33 allows deactivation; PRD §6.2 has no cancellation/refund path; C-03, D14, U-ARCH-12, DB-04.
- **Blocked stories:** E10-S05.

**D-06 — Departure cutoff: origin vs boarding station** · **Gate**
- **Conflict:** FR-2 says "has not departed"; BR-S-17/U-01/C-04 unresolved.
- **Blocked stories:** E04-S01 is Ready\*; the cutoff predicate cannot be finalized.

**D-07 — Explicit hold release** · **Gate**
- **Conflict:** BR U-05 leans "expiry only"; API §5.6 defines `DELETE /bookings/:id/hold`.
- **Blocked stories:** E05-S07.

**D-08 — Multiple concurrent holds per user** · **Low**
- **Conflict:** BR-H-13/U-04 unresolved; lean one active hold per user is not approved.
- **Affects:** E05-S01 validation only. No default may be assumed.

**D-09 — PNR format and length** · **Gate**
- **Conflict:** BR U-12 and DB-07 allow 6–8 alphanumerics; API §5.5 and U-ARCH-20 use exactly 8; the DB validator uses `^[A-Z0-9]{6,8}$`.
- **Blocked stories:** E08-S01 is Ready\*; E01-S04 validator.

**D-10 — Operator trip scope: all trips vs assigned** · **Low**
- **Conflict:** BR-R-16/U-10 unresolved; U-ARCH-13 declares "all trips" approved.
- **Affects:** E02-S06, E10-S01, E10-S02. Lean: all trips (single operator).

**D-11 — Fare/time changes after bookings exist** · **Gate**
- **Conflict:** BR-S-13/U-02/DM-06 unresolved; fare is locked at hold by A-12 (unapproved), yet FR-29 lets operators set fares.
- **Affects:** no current story edits a trip, but E05-S01 and E06-S02 depend on locked-fare semantics. A trip-edit feature must not be added without approval.

**D-12 — Allowed passenger gender values** · **Gate**
- **Conflict:** API §5.2 uses `male | female | other`; DB-10 says the enum is pending.
- **Blocked stories:** E06-S01 is Ready\*.
- **Needed decision:** approve the enum before writing the validator.

**D-13 — Email verification link lifetime** · **Low**
- **Conflict:** BR U-09/DM-08 unresolved; lean 24 hours.
- **Affects:** E02-S03. The verification gate itself is approved.

**D-14 — Missing acceptance/traceability documents** · **Process**
- **Conflict:** requested documents do not exist.
- **Affects:** E01-S13; all story "AC/rules" references use PRD §7 or business rules.

**D-15 — Bounce/undeliverable handling mechanism** · **Gate**
- **Conflict:** PRD §9 E-21 and BR-E-07 require it; no provider webhook contract, field, or acceptance test exists. Provider choice is only a lean (U-ARCH-04).
- **Blocked stories:** E09-S05.

**D-16 — Session collection documentation drift** · **Low**
- **Conflict:** `SYSTEM_ARCHITECTURE.md §6` says `sessions` is missing from the DB design; `DATABASE_DESIGN.md §4.2.1` now includes it.
- **Affects:** E01-S04, E01-S12. Documentation correction, not a product decision.

**D-17 — Auto-assign contract missing** · **Gate**
- **Conflict:** FR-11 requires manual or auto-assign; API `POST /bookings` requires an explicit `seatNumbers` array and has no auto-assign option.
- **Blocked stories:** E05-S03.

**D-18 — Deactivation endpoints missing from the API contract** · **Gate**
- **Conflict:** FR-33 (P1) permits deactivating users and trips, but `API_SPECIFICATION.md` exposes neither endpoint. Sign-in defines a "deactivated" 403 without a way to reach that state.
- **Blocked stories:** E02-S10, E10-S05.

**D-19 — Trip status stored vs derived** · **Low**
- **Conflict:** DM-05 unresolved; DB-12 leans stored and advanced by a job; architecture §10 includes an "advance trips" job.
- **Affects:** E03-S05, E07-S08, E04-S01. Lean is stored, but must be confirmed.

**D-20 — User deactivation semantics** · **Low**
- **Conflict:** BR-R-08/A-20 define behaviour but the session/booking boundary (invalidate sessions? allow re-activation?) is unspecified.
- **Blocked stories:** E02-S10.

**D-21 — "Cancellation" referenced in `AGENTS.md`** · **Low**
- **Conflict:** `AGENTS.md` requires cancellation tests; PRD §6.2 excludes cancellation entirely.
- **Affects:** no story. PRD takes precedence; no cancellation work is planned. Documentation should be corrected to avoid future scope creep.

**D-22 — Final email provider** · **Low**
- **Conflict:** U-ARCH-04 is only a lean (Resend); no approval recorded.
- **Affects:** E09-S01, E09-S05. The provider port isolates the choice, but the adapter cannot be finalized without approval.

### 11.2 Assumptions relied on (not authority)

Stories may proceed on these **only after approval**, per `BUSINESS_RULES.md §1` precedence rules. The most load-bearing ones:

| Assumption | Affects |
|---|---|
| A-07 / U-03 (inventory model) | Superseded by D-01; do not implement until decided |
| A-08 (auto-assign lowest seats) | E05-S03 |
| A-09 / A-10 / A-11 (fixed TTL, timestamp authority, no extension) | E05-S01, S04, S05, S06 |
| A-12 / A-13 / A-14 (fare lock, user-bound hold, no explicit release) | E05, E06-S02 |
| A-16 / U-12 (PNR format) | E08-S01 |
| A-18 (email retry then log) | E09-S02 |
| A-19 (fresh role read per request) | E02-S06 |
| A-20 (deactivated users keep bookings) | E02-S10 |
| A-01–A-06 (route and trip validation) | E03-S01, S04, S05 |

### 11.3 Gate-0 recommendation

Before any implementation, decide in this order:

1. **D-01** inventory model (unblocks 53 points and three Ready\* stories).
2. **D-02** late payment, **D-03** refunds/remediation, **D-04** decline/retry (payments cannot be built safely without these).
3. **D-05** trip deactivation and **D-06** departure cutoff.
4. **D-09** PNR, **D-12** gender, **D-17** auto-assign, **D-18/D-20** deactivation (small but contract-shaping).
5. **D-14/D-16/D-21** documentation corrections.

Until these are recorded, only E01-S12/E01-S13 may proceed.

---

## 12. Requirements traceability

### 12.1 Functional requirements

| Requirement | Stories |
|---|---|
| FR-1 Search by origin, destination, date | E03-S02, E04-S01, E04-S05 |
| FR-2 Route order, not departed, seats available | E04-S01, E04-S02 |
| FR-3 Show times, duration, train, fare, seats | E04-S02, E04-S04, E04-S06 |
| FR-4 Sort by departure or price (P1) | E04-S03 |
| FR-5 Register with unique email | E02-S01, E02-S02 |
| FR-6 Verify email before first booking | E02-S03 |
| FR-7 Sign in/out with secure sessions | E02-S04 |
| FR-8 Exactly one role, server-assigned | E02-S01, E02-S06, E02-S07 |
| FR-9 Password reset (P1) | E02-S09 |
| FR-10 Signed-in verified passenger selects 1–100 seats | E05-S01, E06-S01 |
| FR-11 Manual or auto seat selection | E04-S08, E05-S03 |
| FR-12 Seats held for a configurable window | E05-S01, E05-S04, E05-S05 |
| FR-13 Passenger details and booking contact | E06-S01, E06-S03 |
| FR-14 No per-person limit; only availability | E05-S01, E06-S01 |
| FR-15 Fare shown before payment; total = seats × fare | E06-S02, E06-S04 |
| FR-16 Confirmation, booked seats, PNR | E07-S06, E08-S01 |
| FR-17 Failure/expiry releases seats | E05-S05, E05-S06, E07-S07 |
| FR-18 View own bookings | E08-S02, E08-S03, E08-S04 |
| FR-19 Ticket page by PNR (P1) | E08-S03, E08-S05 |
| FR-20 SSLCommerz hosted checkout in BDT | E07-S01, E07-S02 |
| FR-21 Payment status authoritative from gateway | E07-S03 |
| FR-22 Idempotent payment handling | E05-S02, E07-S02, E07-S05, E07-S12 |
| FR-23 Record every payment attempt | E07-S03, E07-S05 |
| FR-24 Verification email | E09-S03 |
| FR-25 Booking confirmation email | E09-S04 |
| FR-26 Asynchronous email, retried, never rolls back | E09-S01, E09-S02, E09-S06 |
| FR-27 Password reset email (P1) | E02-S09 |
| FR-28 Operator manages trains and routes | E03-S03, E03-S04, E03-S06 |
| FR-29 Operator creates trips, fare, occupancy | E03-S05, E03-S07, E10-S01 |
| FR-30 Operator views bookings on their trips | E10-S02, E10-S03 |
| FR-31 Admin manages stations | E03-S01, E03-S08 |
| FR-32 Admin views/assigns roles | E02-S07, E02-S08 |
| FR-33 Admin deactivates user or trip (P1) | E02-S10, E10-S05 |
| FR-34 Admin searches bookings (P1) | E10-S04 |

### 12.2 Non-functional requirements

| Requirement | Stories |
|---|---|
| NFR-1 No seat confirmed twice, enforced in DB | E01-S04, E05-S01, E05-S08, E07-S06, E07-S12 |
| NFR-2 Last-seat race resolves to one success | E05-S01, E05-S08 |
| NFR-3 No confirmed booking without payment and booked seats | E07-S06, E07-S12 |
| NFR-4 Auth and server-side authorization everywhere | E01-S05, E02-S06, E11-S01, E11-S02 |
| NFR-5 Privacy and no sensitive logging | E01-S06, E11-S05 |
| NFR-6 Secrets only in environment config | E01-S02, E11-S07 |
| NFR-7 Search p95 < 1s | E04-S01, E04-S02 |
| NFR-8 99.5% availability | E01-S09, E11-S06 |
| NFR-9 Email deliverability and bounce logging | E09-S01, E09-S02, E09-S05 |
| NFR-10 WCAG 2.1 AA basics | E02-S05, E04-S08, E06-S03, E08-S04, E12-S01, E12-S04 |
| NFR-11 Usable from 360px | E05-S04, E06-S03, E08-S04, E12-S02 |
| NFR-12 TypeScript boundaries and tests | E01-S01, E01-S07, E01-S08 |
| NFR-13 Split deployment and environment config | E01-S09 |

### 12.3 Business-rule coverage

| Rule group | Stories |
|---|---|
| BR-S-01–S-20 (schedules, search) | E03-S04, E03-S05, E04-S01, E04-S02 |
| BR-A-01–A-12 (segments, availability) | E03-S05, E04-S02, E04-S07, E05-S01, E05-S03, E06-S01 |
| BR-H-01–H-13 (holds, expiry) | E05-S01, E05-S02, E05-S04, E05-S05, E05-S06, E05-S07 |
| BR-B-01–B-18 (booking lifecycle) | E05-S01, E06-S01, E07-S06, E08-S01 |
| BR-P-01–P-14 (payments) | E07-S01–E07-S13 |
| BR-E-01–E-09 (email) | E09-S01–E09-S06 |
| BR-R-01–R-24 (permissions) | E02-S06, E02-S07, E08-S03, E10-S02, E11-S01 |

---

## 13. Review checklist and next steps

### 13.1 Decisions requested from the product owner

- [ ] Approve the 12 epics and 92 stories as the delivery backlog.
- [ ] Approve the P0/P1 cut line (27 P1 points excluded from MVP).
- [ ] Resolve **D-01** inventory model first; it blocks 53 points.
- [ ] Resolve **D-02**, **D-03**, **D-04** before any payment work.
- [ ] Resolve **D-05**, **D-06**, **D-09**, **D-12**, **D-17**, **D-18**, **D-20** before the affected stories.
- [ ] Decide whether `API_SPECIFICATION.md §7` (admin refunds) is in MVP scope.
- [ ] Confirm the email provider and bounce-handling requirements.
- [ ] Authorize E01-S13 (acceptance criteria and traceability documents) or waive it.
- [ ] Confirm the first sprint candidate set from the Ready stories only.

### 13.2 Explicit non-goals for this backlog

No story implements cancellation, refunds to passengers, waitlists, seat classes, quotas, multi-leg trips, dynamic pricing, discounts, saved cards, SMS/push notifications, native apps, real-time tracking, or financial reporting. The only refund-adjacent stories (E07-S10/S11) are **blocked** and would be an approved scope change, not an existing requirement.

### 13.3 What happens next

1. Review `docs/EPICS.md` and this document.
2. Record decisions for D-01–D-06 and update the source documents so they agree.
3. Re-baseline the blocked estimates after each decision.
4. Select a first sprint from **Ready** stories in dependency order (E-01 only until Gate 0 is closed).
5. Do not begin implementation of any **Blocked** story.
