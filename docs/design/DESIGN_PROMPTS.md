# Design Prompt Playbook — Railway Express Tickets

- **Status:** Draft for review
- **Purpose:** A runnable sequence of prompts that takes the approved specifications in `docs/` and produces the application design, one artifact at a time.
- **Audience:** Whoever drives the design work — product, design, or an AI coding agent.
- **Sources:** `docs/PRD.md`, `docs/BUSINESS_RULES.md`, `docs/DOMAIN_MODEL.md`, `docs/DATABASE_DESIGN.md`, `docs/API_SPECIFICATION.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/TECH_STACK.md`, `docs/CODING_STANDARDS.md`, `docs/EPICS.md`, `docs/PRODUCT_BACKLOG.md`, `AGENTS.md`
- **Last updated:** 2026-12-01

---

## 1. How to use this file

1. Run **one prompt per session**. Do not batch steps; each step's output is the input to the next.
2. Paste the prompt exactly as written. Every prompt is self-contained and restates its own guardrails.
3. Save the output to the file named in the prompt, inside `docs/design/`. One artifact per step.
4. Review the artifact before moving on. If a step exposes an unresolved decision, stop and get it approved — do not let the next step assume an answer.
5. **Step 0 is a hard gate.** The repository documents disagree in several places; designing on top of a contradiction produces work that must be thrown away.
6. These prompts produce **design artifacts, not application code**. The implementation prompts in Part D come only after Step 22 signs off.

### Artifact map

| Step | Artifact |
|---|---|
| 0 | `docs/design/00-design-brief.md` |
| 1 | `docs/design/01-product-and-personas.md` |
| 2 | `docs/design/02-user-journeys.md` |
| 3 | `docs/design/03-information-architecture.md` |
| 4 | `docs/design/04-design-system.md` |
| 5 | `docs/design/05-passenger-wireframes.md` |
| 6 | `docs/design/06-operator-admin-wireframes.md` |
| 7 | `docs/design/07-states-accessibility-responsive.md` |
| 8 | `docs/design/08-ux-copy.md` |
| 9 | `docs/design/09-domain-and-state-design.md` |
| 10 | `docs/design/10-data-and-index-design.md` |
| 11 | `docs/design/11-api-contract-design.md` |
| 12 | `docs/design/12-backend-module-design.md` |
| 13 | `docs/design/13-auth-and-authorization-design.md` |
| 14 | `docs/design/14-payment-design.md` |
| 15 | `docs/design/15-email-outbox-design.md` |
| 16 | `docs/design/16-background-jobs-design.md` |
| 17 | `docs/design/17-security-and-privacy-design.md` |
| 18 | `docs/design/18-observability-and-audit-design.md` |
| 19 | `docs/design/19-test-strategy.md` |
| 20 | `docs/design/20-deployment-and-operations-design.md` |
| 21 | `docs/design/21-delivery-plan.md` |
| 22 | `docs/design/22-design-review-checklist.md` |

---

## 2. Scope guardrails (shared by every step)

The MVP is deliberately small. Every prompt inherits these facts:

- **Journey:** search → select seats → hold → passenger details → pay via SSLCommerz → confirmed ticket by email.
- **Roles:** exactly `passenger`, `operator`, `admin`. Roles are assigned server-side only.
- **Inventory:** every train has exactly 100 identical seats; one fare per trip; total = seats × fare; currency BDT.
- **Stack:** Next.js App Router in `client/`, Express + TypeScript in `server/`, MongoDB Atlas replica set with the native driver, Better Auth, SSLCommerz hosted checkout, transactional email outbox, Zod validation.
- **Explicitly out of scope:** cancellation, refunds, waitlists, seat classes/coaches/quotas, per-person ticket limits, multi-leg/round trips, dynamic pricing/promos/loyalty, saved cards, SMS/push/in-app notifications, native apps, train tracking, reporting/exports.
- **Non-negotiables:** no confirmed booking without a captured payment; no seat confirmed twice; server is the only authority for price, status, and roles; no secrets or PII in the client bundle, logs, or error responses; WCAG 2.1 AA basics and 360px width.

**Standing instruction for every prompt:** do not invent product behavior, do not add scope from the exclusion list, do not silently resolve an open decision, and stop when the named artifact is complete.

---

## 3. Open decisions and known conflicts

Step 0 catalogs these. Until each is approved, design around it explicitly rather than assuming an answer.

| # | Conflict / open item | Where it appears |
|---|---|---|
| 1 | **Inventory model:** whole-trip seat occupancy vs segment-based inventory | DOMAIN_MODEL §4.8 / BR A-03 vs DATABASE_DESIGN DB-01 / SYSTEM_ARCHITECTURE AD-05; backlog **D-01** |
| 2 | **Departure cutoff basis:** origin station vs boarding station | BUSINESS_RULES U-01; backlog **D-06** |
| 3 | **Late payment after hold expiry:** confirm, flag, or refund — PRD AC-5.4 has no defined outcome | BUSINESS_RULES U-07/C-05; backlog **D-02** (launch blocker) |
| 4 | **Refunds:** PRD excludes all refunds, API_SPECIFICATION §7 defines admin refund endpoints | PRD §6.2 vs API §7; backlog **D-03** |
| 5 | **PNR length:** 6–8 characters vs 8 characters | DOCS disagree; backlog **D-09** |
| 6 | **Sessions collection:** required for server sessions but absent from the database design | SYSTEM_ARCHITECTURE §6; U-ARCH-21 |
| 7 | **Trip deactivation with confirmed bookings** | BUSINESS_RULES C-03; backlog **D-05** |
| 8 | **Explicit hold release:** API defines it, business rules lean expiry-only | API §5.6 vs BUSINESS_RULES U-05; backlog **D-07** |
| 9 | **Gender values:** enum not approved | DATABASE_DESIGN DB-10 |
| 10 | **Trip status:** stored vs derived from time | DOMAIN_MODEL DM-05 |
| 11 | **Auto-assign seats:** business rule assumes it, API requires explicit seat numbers | BUSINESS_RULES A-12 vs API §5.1; backlog **D-17** |
| 12 | **Fare/times after bookings exist:** may they change? | DOMAIN_MODEL DM-06; BUSINESS_RULES U-02; backlog **D-11** |

> If a design step cannot proceed without one of these, the correct output is a blocked design section plus a written question — not a guess.

---

## 4. Step-by-step prompts

### Phase A — Readiness

#### Step 0 — Design readiness brief (hard gate)

```text
You are the design lead for the Railway Express Tickets platform: a Bangladesh Railway MVP where a passenger searches trips, holds seats, pays with SSLCommerz, and receives a ticket by email.

Read, in this order: AGENTS.md, docs/PRD.md, docs/BUSINESS_RULES.md, docs/DOMAIN_MODEL.md, docs/DATABASE_DESIGN.md, docs/API_SPECIFICATION.md, docs/SYSTEM_ARCHITECTURE.md, docs/TECH_STACK.md, docs/CODING_STANDARDS.md, docs/EPICS.md, docs/PRODUCT_BACKLOG.md, and docs/design/DESIGN_PROMPTS.md section 3.

Task: produce a design-readiness brief. Do not design anything yet.

Deliverable: docs/design/00-design-brief.md with these sections:
1. Product summary in one paragraph (what it does, for whom, the four money-critical guarantees).
2. Confirmed MVP scope: in-scope capabilities and explicit exclusions, quoting requirement IDs.
3. Cross-document conflicts: a table with conflict ID, document A claim, document B claim, why it matters to design, and who must decide.
4. Open decision register: ID, question, affected design steps, blocking status.
5. Facts you may design around: a short list you consider approved and safe.
6. Questions for the product owner, ranked by how many later steps they block.
7. Recommended run order for Steps 1-22, noting which steps are blocked until decisions close.

Rules: do not choose a side in any conflict; do not add scope; do not write application code. Tag every statement with its source document. Stop after the brief and repeat the top five questions verbatim at the end.
```

---

### Phase B — Product and UX design

#### Step 1 — Product definition, personas, and jobs

```text
You are a senior product designer for the Railway Express Tickets platform. Read docs/design/00-design-brief.md and docs/PRD.md §2 and §7, plus docs/EPICS.md §2.

Task: define the product experience contract.

Deliverable: docs/design/01-product-and-personas.md containing:
1. One-line product promise and the four jobs-to-be-done (find a trip, secure seats, pay safely, prove the ticket).
2. Three personas — passenger, operator, admin — with goals, context (device, connectivity, literacy with online payment), frustrations, and what "success" looks like.
3. Primary passenger scenarios: a solo traveller, a family booking several seats, a passenger whose hold expires mid-checkout.
4. What each role must never see or do, taken from the PRD permission rules.
5. Product principles for this MVP: price transparency, no false confirmation, seat truth over optimism, mobile-first, minimal steps.
6. Success measures mapped to O1-O5 and the release criteria, stated as UX outcomes (not analytics implementation).
7. A short list of experience risks (e.g. payment redirect loss, hold expiry, seat conflict) and the design posture for each.

Constraints: no new features, no cancellation/refund/waitlist/class concepts. Everything must trace to a PRD or BUSINESS_RULES ID. Stop after the document.
```

#### Step 2 — User journeys and flow diagrams

```text
You are a product designer. Read docs/PRD.md §7, docs/BUSINESS_RULES.md (booking, hold, payment, email, permission sections), docs/SYSTEM_ARCHITECTURE.md §9.2, and docs/design/01-product-and-personas.md.

Task: design the end-to-end journeys before any screen.

Deliverable: docs/design/02-user-journeys.md containing:
1. Passenger happy path as a numbered journey with entry points, decisions, and exits: search -> results -> trip/seat map -> auth gate -> hold -> passenger details -> payment -> confirmation -> email.
2. Failure journeys: no trips found, seat conflict at hold, hold expires during checkout, payment declined, payment timeout, duplicate callback, email failure, unverified email, unauthenticated booking attempt.
3. Operator journey: create train -> create route -> schedule trip -> inspect occupancy.
4. Admin journey: manage stations -> assign roles -> search bookings (P1).
5. A Mermaid flowchart per journey. Every node must map to a screen, API endpoint, or background job that exists in the approved docs.
6. Explicit "never happens" list: no client-side confirmation, no silent seat substitution, no price change after hold, no cancellation path.
7. Open-decision callouts placed on the exact journey branch they affect (late payment, hold release, refunds).

Rules: do not invent screens or endpoints. If a journey needs something the docs do not define, mark it BLOCKED with the decision ID. Stop after the document.
```

#### Step 3 — Information architecture, sitemap, and route map

```text
You are an information architect for the Railway Express Tickets Next.js client. Read docs/SYSTEM_ARCHITECTURE.md §4.2, docs/API_SPECIFICATION.md §11, docs/PRD.md §2, and docs/design/02-user-journeys.md.

Task: define the site structure and route-level access rules.

Deliverable: docs/design/03-information-architecture.md containing:
1. Sitemap grouped by area: public, auth, passenger, operator, admin, plus shared account surfaces.
2. Route table with path, purpose, rendering mode (server/client component), and the API calls each route makes.
3. Access matrix: route x role x signed-in state x email-verified state, with the expected redirect or 403 behavior.
4. Navigation model: header, mobile navigation, footer, breadcrumbs; what each role sees.
5. URL/state conventions: search params, booking and PNR routes, deep-link behavior.
6. Loading, empty, not-found, and error boundaries per area.
7. A Mermaid sitemap diagram.
8. Pages the docs imply but do not name — listed as questions, not invented.

Constraints: use only routes described in SYSTEM_ARCHITECTURE §4.2 or implied by the API specification; mark gaps BLOCKED. Stop after the document.
```

#### Step 4 — Visual direction and design system

```text
You are a product designer and front-end design lead. Read docs/TECH_STACK.md §2.1, docs/CODING_STANDARDS.md §8, docs/PRD.md NFR-10 and NFR-11, and docs/design/03-information-architecture.md.

Task: define a visual language that is distinctive, not a templated dashboard.

Deliverable: docs/design/04-design-system.md containing:
1. Design direction statement: three adjectives, the feeling the booking flow should create, and one thing it must not look like.
2. Color system in OKLCH or hex: base neutrals, brand, accent, plus semantic status colors for available, held, booked, confirmed, failed, expired, warning, and focus. Include contrast ratios against backgrounds.
3. Typography: font families (with fallbacks), scale, weights, line heights, and rules for ticket/PNR display.
4. Spacing, radius, border, elevation, and motion tokens; a reduced-motion rule.
5. Component inventory mapped to the product: buttons, inputs, selects, date picker, station combobox, trip card, seat button, seat legend, countdown timer, stepper, price summary, status badge, alert, dialog, table, empty state, skeleton, toast, pagination.
6. Seat map visual specification: 100 seats, numbering scheme, aisle grouping, states, selected/disabled/focus visuals, mobile layout.
7. Icon set and illustration policy (Lucide only; no decorative illustrations that slow the flow).
8. Dark mode decision: include or exclude, with rationale.
9. Do/don't examples for the highest-risk surfaces: price, payment, hold timer.

Rules: the palette must pass WCAG 2.1 AA for text and UI states; seat states must not rely on color alone. Do not produce code beyond token tables and CSS variable names. Stop after the document.
```

#### Step 5 — Passenger flow wireframes

```text
You are a UX designer producing low-fidelity wireframes for the Railway Express Tickets passenger flow. Read docs/design/03-information-architecture.md, docs/design/04-design-system.md, docs/API_SPECIFICATION.md §3-§6, and docs/PRD.md §7.

Task: specify every passenger screen at layout level. No visual polish, no code.

Deliverable: docs/design/05-passenger-wireframes.md containing, for each screen:
- Purpose and the single primary action.
- Layout regions (header, content, aside, footer) with element order for desktop and 360px.
- Content blocks and data fields, sourced from the API response.
- Interactive elements and their states.
- Validation and error placement.
- Navigation in and out, including back behavior during a live hold.
- Accessibility notes: landmarks, heading order, focus order, labels.

Screens: home, search form, search results, trip details, seat map, auth prompt/redirect, register, login, verify email, checkout passenger details, checkout summary, payment launch, payment return (success/fail/cancel), booking confirmation, my bookings, booking/ticket detail.

Rules: the price must be visible before payment; the hold countdown must be visible from hold creation to payment; seat conflicts must name the affected seats; never show a confirmed state the server has not returned. Mark late-payment UI BLOCKED on D-02. Stop after the document.
```

#### Step 6 — Operator and admin console wireframes

```text
You are an enterprise UX designer. Read docs/PRD.md §4.6, docs/API_SPECIFICATION.md §8-§9, docs/SYSTEM_ARCHITECTURE.md §8.2, and docs/design/04-design-system.md.

Task: specify the operator and admin screens.

Deliverable: docs/design/06-operator-admin-wireframes.md containing, per screen: purpose, primary action, layout at desktop and 1280px minimum, table columns, filters, forms with field rules, confirmation dialogs, and empty/error states.

Operator screens: train list/create, route list/create with ordered stops and offsets, trip scheduler (date, departure, fare), occupancy breakdown, trip manifest.
Admin screens: station list/create/update/deactivate, user list with role assignment, booking search by PNR or email (P1), audit trail view (P1).

Rules:
- Role changes require a confirmation dialog that names the user and the new role.
- Deactivation must show the consequence and must not imply cancellation.
- Occupancy must distinguish available, held, booked per segment only if D-01 approves segment inventory; otherwise show whole-trip occupancy and flag it.
- No screen may offer a cancel/refund action until D-03 is approved.
Stop after the document.
```

#### Step 7 — States, accessibility, and responsive specification

```text
You are an accessibility and interaction designer. Read docs/PRD.md NFR-10/NFR-11, docs/CODING_STANDARDS.md §8, docs/design/04-design-system.md, and docs/design/05-passenger-wireframes.md.

Task: define the state matrix and the accessibility contract.

Deliverable: docs/design/07-states-accessibility-responsive.md containing:
1. State matrix per screen: default, loading, skeleton, empty, partial, validation error, server error, 401, 403, 404, 409 conflict, 429, offline/degraded.
2. Hold-specific states: counting down, under 2 minutes, expired, conflict, payment in progress, payment unknown.
3. Keyboard map for the seat map: arrow navigation, space/enter selection, skip links, escape behavior, focus return after dialogs.
4. Screen reader contract: seat labels, live-region announcements for seat count, timer thresholds, and payment status.
5. Responsive breakpoints and layout changes at 360, 768, 1024, 1280, 1440.
6. Motion and reduced-motion rules; no animation that implies success before the server confirms.
7. WCAG 2.1 AA checklist mapped to the core flows, with the specific criterion for each item.
8. Testable acceptance statements for keyboard-only seat selection and 360px checkout.

Rules: no state may be communicated by color alone; errors must be field-level and summarized; the timer must not rely on sound. Stop after the document.
```

#### Step 8 — UX copy and error language

```text
You are a content designer. Read docs/PRD.md §7 and §9, docs/API_SPECIFICATION.md §1.6, and docs/design/05-passenger-wireframes.md.

Task: write the interface copy for the critical path.

Deliverable: docs/design/08-ux-copy.md containing:
1. Voice and tone rules: plain language, BDT formatting, sentence case, no blame, no false reassurance.
2. Copy tables for: search labels and validation, seat legend and conflict messages, hold countdown and expiry, passenger form labels and errors, price summary, payment launch and return, confirmation and ticket, email verification, role assignment, station deactivation.
3. Error-code to human-message mapping for the API codes in the specification (validation, unauthenticated, forbidden, not found, seat conflict, hold expired, rate limited, gateway, internal), with the safe fallback.
4. Empty-state and success-state copy.
5. PNR and ticket formatting rules.
6. A "never say" list: no "booking confirmed" before server confirmation, no "seat reserved forever", no promises about refunds or cancellation.
7. Localization note: English UI for MVP, BDT and Asia/Dhaka formatting; flag any copy that assumes another locale.

Rules: messages must tell the user what happened and the next action. Never expose internal codes alone. Stop after the document.
```

---

### Phase C — Technical design

#### Step 9 — Domain model, state machines, and invariants

```text
You are a solution architect. Read docs/DOMAIN_MODEL.md, docs/BUSINESS_RULES.md, and docs/design/02-user-journeys.md.

Task: validate and refine the domain design for implementation, without changing approved rules.

Deliverable: docs/design/09-domain-and-state-design.md containing:
1. Bounded contexts and aggregate roots, with the ownership boundary for Seat (inventory owns, booking allocates).
2. Entity and value-object list with the fields the implementation needs, marked required/derived.
3. State machines as Mermaid diagrams and transition tables for Booking, Seat, Payment, Trip, User, Route version, and EmailDelivery, with guard, side effects, and idempotency rule per transition.
4. Invariants I-01 to I-19 restated as enforceable checks: database constraint, transaction rule, or application rule.
5. Sequence diagrams for: create hold, confirm payment, expire hold, fail payment, late payment (flagged BLOCKED), create trip with 100 seats, register and queue verification email.
6. Contradictions with the PRD or database design, listed as BLOCKED items with decision IDs.
7. A table of domain events and who consumes them.

Rules: do not resolve DM-01 to DM-18 questions. Present the lean only where the docs already do, labeled as unapproved. Stop after the document.
```

#### Step 10 — Data model, indexes, and transaction design

```text
You are a database architect for MongoDB. Read docs/DATABASE_DESIGN.md, docs/CODING_STANDARDS.md §5, docs/SYSTEM_ARCHITECTURE.md §6 and §9.3, and docs/design/09-domain-and-state-design.md.

Task: turn the database design into an implementable schema plan.

Deliverable: docs/design/10-data-and-index-design.md containing:
1. Collection list with purpose, owner module, and document shape (field, BSON type, required, default, validation).
2. Embedded vs referenced decisions with rationale.
3. Index plan: every index, its keys, uniqueness, partial filter, and the query it serves. Include the seat uniqueness guard, PNR, tran_id, val_id, one-succeeded-payment-per-booking, idempotency keys, and search indexes.
4. TTL indexes and retention, including sessions and auth tokens if approved.
5. Transaction catalogue: operation, collections touched, read/write concern, and the exact race the transaction closes.
6. Segment claim mechanics (if D-01 approves segment inventory): the conditional update predicate, the arrayFilters shape, and how expired holds are treated as available; otherwise the whole-trip equivalent.
7. A worked example of two concurrent claims for the last seat, showing the winning and losing writes.
8. Migration/setup strategy: idempotent validator and index script, ordering, and rollback safety.
9. Open schema decisions from the database design, restated with impact.

Rules: no application code. Where the source documents conflict, show both options side by side and label them BLOCKED. Stop after the document.
```

#### Step 11 — API contract design

```text
You are an API designer. Read docs/API_SPECIFICATION.md in full, docs/CODING_STANDARDS.md §3-§4, docs/design/03-information-architecture.md, and docs/design/10-data-and-index-design.md.

Task: confirm and complete the REST contract for the screens and flows already designed.

Deliverable: docs/design/11-api-contract-design.md containing:
1. Global conventions: base paths, versioning, content type, auth, headers, success and error envelopes, request IDs, pagination, rate-limit headers.
2. Endpoint catalogue: method, path, role, purpose, request schema, response schema, error codes, idempotency behavior.
3. Zod schema sketches for every request body, query, and params object, with strict mode noted.
4. Error catalogue mapping domain code -> HTTP status -> client behavior.
5. Contract tests that must exist per endpoint (happy, validation, auth, ownership, conflict).
6. Gaps: screens that need data no endpoint provides, and endpoints with no screen; each marked BLOCKED or out of scope.
7. OpenAPI generation approach and where the spec is served.

Rules: do not add endpoints for excluded features, including refunds unless D-03 is approved. Do not change approved response shapes without flagging it. Stop after the document.
```

#### Step 12 — Backend module and layering design

```text
You are a backend architect. Read docs/SYSTEM_ARCHITECTURE.md §5, docs/CODING_STANDARDS.md §2, and docs/design/09-domain-and-state-design.md.

Task: design the Express codebase structure module by module.

Deliverable: docs/design/12-backend-module-design.md containing:
1. Directory tree for server/src with modules identity, inventory, booking, payment, notification, audit, and shared.
2. Per module: domain files, application use cases, ports, infrastructure repositories/adapters, HTTP routers, and the public surface other modules may call.
3. Dependency graph as Mermaid, proving no cross-module repository access and no cycle.
4. Port interfaces with TypeScript signatures: PaymentGatewayPort, EmailProviderPort, Clock, IdGenerator, UnitOfWork, and the cross-module services.
5. Use-case catalogue: name, actor, inputs, outputs, transaction boundary, emitted audit event, emitted domain event.
6. Composition root: how dependencies are wired at startup and in tests.
7. Error strategy: typed errors, mapping table, and where request IDs enter.
8. Rules for adding a new endpoint, so later work stays consistent.

Rules: no implementation code beyond interface sketches. Do not introduce new modules, queues, caches, or ORMs. Stop after the document.
```

#### Step 13 — Authentication and authorization design

```text
You are a security-minded application architect. Read docs/SYSTEM_ARCHITECTURE.md §7-§8, docs/CODING_STANDARDS.md §6, docs/API_SPECIFICATION.md §2 and §9.3-§9.4, and docs/design/12-backend-module-design.md.

Task: design identity and access end to end.

Deliverable: docs/design/13-auth-and-authorization-design.md containing:
1. Better Auth configuration: adapter, collections, additional `role` field with input disabled, email verification, session lifetime and rotation, cookie attributes.
2. Cross-origin cookie strategy for Next.js on one origin and Express on another, with local, preview, and production settings.
3. Request pipeline: session resolution, user load, role resolution per request, verification gate, rate limit.
4. Authorization matrix from the PRD, implemented as middleware plus object-level checks.
5. Ownership rules: booking access, operator scope, admin scope; the 401/403/404 decision table.
6. Registration, login, logout, verification, reset, and deactivation flows as sequence diagrams.
7. Failure modes: expired session, revoked session, unverified email, deactivated user, role changed mid-session.
8. Test cases for every negative path.

Rules: no client-trusted role or ownership claims; no secrets in the client. Mark deactivation BLOCKED on D-18/D-20 if the docs still leave it open. Stop after the document.
```

#### Step 14 — Payment integration design

```text
You are a payments integrator designing the SSLCommerz flow. Read docs/SYSTEM_ARCHITECTURE.md §9, docs/PRD.md FR-20 to FR-23, docs/DOMAIN_MODEL.md §4.11, docs/BUSINESS_RULES.md payment section, and docs/design/11-api-contract-design.md.

Task: design a payment flow that cannot double-charge or double-confirm.

Deliverable: docs/design/14-payment-design.md containing:
1. Sequence diagrams for: initiate checkout, user returns success, user returns fail, user returns cancel, IPN arrives first, duplicate IPN, IPN after browser return, gateway timeout, amount mismatch.
2. State machine for Payment and its effect on Booking and Seat.
3. Idempotency design: tran_id generation, Idempotency-Key handling, val_id and bank_tran_id uniqueness, one-success-per-booking guard.
4. Validation API contract: request fields, expected statuses, amount and currency comparison, timeout and retry policy.
5. The atomic confirmation transaction: every write, in order, including PNR, seats, email outbox row, audit event, and the failure rollback behavior.
6. Reconciliation job behavior for unknown outcomes.
7. Late payment after hold expiry: document the options and mark BLOCKED on D-02; do not choose one.
8. Sandbox test matrix: cards/wallets to exercise, replay cases, mismatch cases, and how to reset state.
9. Secret handling and what must never be logged.

Rules: the client is never authoritative; no card data touches the platform; no external call inside a transaction. Stop after the document.
```

#### Step 15 — Email outbox design

```text
You are a backend designer for transactional email. Read docs/SYSTEM_ARCHITECTURE.md §5.1 and §10, docs/PRD.md FR-24 to FR-27, docs/DOMAIN_MODEL.md §4.12, and docs/BUSINESS_RULES.md email section.

Task: design a durable, retryable email pipeline that cannot roll back a booking.

Deliverable: docs/design/15-email-outbox-design.md containing:
1. Outbox document shape and status lifecycle: queued, sending, sent, failed, with lease and attempt fields.
2. Producer points: registration verification, confirmation after payment, password reset (P1); which transaction writes the row.
3. Dispatcher algorithm: atomic claim, batch size, concurrency, lease timeout, backoff schedule, max attempts, dead-letter behavior.
4. Provider port and adapter contract, with error classification (transient vs permanent vs bounce).
5. Template inventory: subject, required variables, plain-text and HTML outline, PNR and seat list rendering rules.
6. Duplicate-send tolerance and why it is safe.
7. Bounce and undeliverable handling, marked BLOCKED if the contract is still missing.
8. Failure isolation test: provider down, booking still confirmed.
9. Observability: queue depth, attempt counts, last error, alert threshold.

Rules: no provider call inside a database transaction; a failed send never changes booking state. Stop after the document.
```

#### Step 16 — Background jobs design

```text
You are a backend architect designing scheduled work. Read docs/SYSTEM_ARCHITECTURE.md §10, docs/BUSINESS_RULES.md hold and payment sections, and docs/design/10-data-and-index-design.md.

Task: specify every background job as an idempotent, bounded unit.

Deliverable: docs/design/16-background-jobs-design.md containing, per job:
- Trigger and schedule.
- Query selection with index used and batch limit.
- Per-item transaction and guard conditions.
- Idempotency proof: what happens if it runs twice or concurrently.
- Failure handling, logging, and alert threshold.
- Metrics emitted.

Jobs: expire holds, dispatch email, reconcile payments, advance trip status, cleanup expired tokens/sessions.
Also include:
1. Trigger mechanism decision (in-process cron vs protected HTTP endpoint) and why, aligned with the chosen deployment.
2. Shared cron secret handling and replay protection.
3. Overlap prevention and job lag monitoring.
4. A table of states each job may and may not write.

Rules: jobs never call external services inside a transaction; jobs never silently confirm a payment. Mark late-payment disposition BLOCKED on D-02. Stop after the document.
```

#### Step 17 — Security and privacy design

```text
You are an application security architect. Read docs/SYSTEM_ARCHITECTURE.md §14, docs/PRD.md NFR-4 to NFR-6 and §9, and docs/CODING_STANDARDS.md §7.

Task: produce a threat model and the concrete controls for this MVP.

Deliverable: docs/design/17-security-and-privacy-design.md containing:
1. Assets: accounts, sessions, seat inventory, bookings, passenger PII, payment references, audit trail.
2. Trust boundaries and data-flow diagram: browser, Next.js, Express, MongoDB, SSLCommerz, email provider.
3. Threat table: threat, STRIDE category, affected surface, likelihood/impact, control, verification test.
4. Controls by layer: transport, headers, CORS, cookies, CSRF posture, rate limits, input validation, output encoding, secret management, dependency and secret scanning.
5. PII map: field, purpose, storage, access, retention, logging rule, redaction rule.
6. Payment-specific controls: no card data, validation API, amount check, replay defense.
7. Abuse cases: seat hoarding, credential stuffing, enumeration of PNR/bookings, webhook forgery, role escalation, operator overreach.
8. Incident response notes: what to log, what to purge, who is notified.
9. Residual risks and accepted gaps.

Rules: every control must be testable and tied to a document ID where one exists. No security theater. Stop after the document.
```

#### Step 18 — Observability and audit design

```text
You are an SRE and audit designer. Read docs/SYSTEM_ARCHITECTURE.md §11, docs/PRODUCT_BACKLOG.md E11, and docs/design/12-backend-module-design.md.

Task: define what the system records and how operators see it.

Deliverable: docs/design/18-observability-and-audit-design.md containing:
1. Structured log schema: fields, types, required context, request correlation.
2. Redaction list and a test that proves no PII or secret is emitted.
3. Audit event catalogue: action name, actor, entity, metadata, the transaction it joins, retention.
4. Metric catalogue: name, type, labels (low cardinality), why it exists, alert threshold.
5. Dashboards: booking funnel, seat conflict rate, payment outcomes, email queue, job lag, error budget.
6. Alert routing and runbook stubs for the top five failures.
7. Trace strategy across Next.js -> Express -> MongoDB, and what is explicitly not traced.
8. Access control for logs and audit data.

Rules: log identifiers, not people; never log email, phone, passenger names, tokens, or gateway credentials. Stop after the document.
```

#### Step 19 — Test strategy and fixtures

```text
You are a test architect. Read docs/CODING_STANDARDS.md §9, docs/TECH_STACK.md §2.9, docs/PRD.md §11, and docs/design/09-domain-and-state-design.md through 18.

Task: define how correctness is proven, starting from the money-critical invariants.

Deliverable: docs/design/19-test-strategy.md containing:
1. Test pyramid with tooling: Vitest unit, Vitest + Supertest integration on a replica-set memory MongoDB, Playwright E2E, axe accessibility checks.
2. Coverage map: every invariant I-01 to I-19, every release criterion, and every negative authorization rule mapped to at least one test.
3. Concurrency test design: two simultaneous holds for the last seat, duplicate IPN, duplicate redirect, hold expiry race, confirm-vs-expire race.
4. Fixture strategy: seeded stations, trains, routes, trips, seats; deterministic IDs and times; clock control.
5. Contract tests between client and server.
6. E2E happy path and failure paths against the SSLCommerz sandbox, including reset strategy.
7. Accessibility and responsive test matrix.
8. Flake control: time, network, sandbox, and database isolation rules.
9. Definition of done per story type: endpoint, screen, job, integration.

Rules: tests for cancellation must not exist; the PRD excludes cancellation. Critical tests are named, not described vaguely. Stop after the document.
```

#### Step 20 — Deployment and operations design

```text
You are a platform engineer. Read docs/SYSTEM_ARCHITECTURE.md §13, docs/TECH_STACK.md §2.10, and docs/PRODUCT_BACKLOG.md E01.

Task: define how the two-repository system runs in each environment.

Deliverable: docs/design/20-deployment-and-operations-design.md containing:
1. Topology diagram: Vercel frontend, persistent Node backend host, MongoDB Atlas, SSLCommerz, email provider, cron trigger.
2. Environment matrix: local, preview, staging, production, with data isolation and gateway mode.
3. Configuration catalogue: variable name, owner, secret or public, example shape (no values), validation rule.
4. Build and release process: checks, artifact, deploy order, backward compatibility rule.
5. Database provisioning and the idempotent setup script runbook.
6. Health and readiness probes, startup checks, graceful shutdown.
7. Backup, restore, and point-in-time recovery expectations.
8. Rollback plan for client, server, and schema.
9. Cost and capacity notes for the expected single-operator load.
10. Go-live checklist and day-one operational tasks, including first-admin bootstrap.

Rules: no secret values, no invented vendor commitments beyond the documented lean. Mark unresolved hosting choices as decisions. Stop after the document.
```

#### Step 21 — Delivery plan and implementation slicing

```text
You are a delivery lead. Read docs/EPICS.md, docs/PRODUCT_BACKLOG.md, and every artifact in docs/design.

Task: convert the design into an ordered, dependency-safe implementation plan.

Deliverable: docs/design/21-delivery-plan.md containing:
1. Gate 0 exit: which decisions must close before any code, and who signs.
2. Phase plan (foundation, identity and inventory, search and holds, checkout and money, history and oversight, hardening) with entry and exit criteria per phase.
3. Slice list: each slice names the stories it covers, the design artifacts it implements, the endpoints and screens it touches, and the tests that must pass.
4. Dependency graph and the critical path, with parallel streams called out.
5. Vertical-slice rule: each slice must be demonstrable end to end or explicitly backend-only.
6. Risk register: D-01 inventory model, D-02 late payment, cross-origin cookies, sandbox reliability, transaction correctness.
7. Definition of done template and review gates.
8. A "do not start yet" list of blocked stories with their decision IDs.
9. Estimated sequence in phases, not dates.

Rules: no scope beyond the approved backlog; blocked stories stay blocked. Stop after the document.
```

#### Step 22 — Design review and sign-off

```text
You are the design review board. Read every artifact in docs/design and the source documents in docs/.

Task: audit the design for completeness, consistency, and readiness.

Deliverable: docs/design/22-design-review-checklist.md containing:
1. Traceability matrix: PRD FR-1 to FR-34, NFR-1 to NFR-13, invariants I-01 to I-19, and release criteria 1-8, each mapped to the design section that satisfies it.
2. Consistency audit: every conflict from 00-design-brief resolved or still marked BLOCKED; no artifact contradicts another.
3. Screen-to-endpoint-to-collection coverage: every screen has data, every endpoint has a caller, every collection has an owner.
4. Risk review: unresolved decisions, single points of failure, untested invariants.
5. Scope audit: no excluded feature appears anywhere in the design.
6. Accessibility and responsive sign-off criteria.
7. Security sign-off checklist.
8. Open questions, ranked, with the artifact they block.
9. Go/no-go recommendation with conditions.

Rules: be adversarial. A missing trace is a finding, not a footnote. Do not approve the design if any launch-blocking decision remains open. Stop after the document.
```

---

## 5. Part D — Implementation prompts (only after Step 22)

These are intentionally shorter: the design artifacts carry the detail. Use them one slice at a time, in order, and stop at the slice boundary.

### I1 — Foundation

```text
Read AGENTS.md, docs/design/12-backend-module-design.md, docs/design/20-deployment-and-operations-design.md, and docs/design/21-delivery-plan.md. Implement the foundation slice only: client/ and server/ scaffolds with strict TypeScript, linting, Zod-validated env config, MongoDB replica-set connection with UnitOfWork, HTTP envelope and error middleware, structured logging with redaction, test harness, health probes, and CI for typecheck/lint/test. Do not build business endpoints or screens. Run the full suite and report files changed, decisions, and test results.
```

### I2 — Identity and inventory

```text
Read docs/design/13-auth-and-authorization-design.md, docs/design/10-data-and-index-design.md, and docs/design/21-delivery-plan.md. Implement Better Auth on Express with the role field, registration, verification, sign-in/out, RBAC and ownership middleware, station administration, train create/list, immutable route versions with validated stops, and the auth plus station/operator UI. Do not implement trips or seats yet. Run the relevant tests, including negative authorization cases, and report.
```

### I3 — Search and holds

```text
Read docs/design/09-domain-and-state-design.md, docs/design/10-data-and-index-design.md, docs/design/11-api-contract-design.md, and docs/design/19-test-strategy.md. Implement trip creation with 100 seats, trip search, trip details, seat availability, atomic hold creation with idempotency and conflict responses, the expiry sweeper, and the search/trip/seat-map UI with countdown. Follow the approved inventory decision exactly. Add the last-seat concurrency and expiry tests. Run the suite and report.
```

### I4 — Checkout, payment, and email

```text
Read docs/design/14-payment-design.md, docs/design/15-email-outbox-design.md, and docs/design/16-background-jobs-design.md. Implement passenger details with server-computed totals, SSLCommerz session initiation, validation API verification, success/fail/cancel routes, replay-safe IPN, the atomic confirmation transaction with PNR and email outbox, the email dispatcher, and the checkout and payment-return UI. Add duplicate-callback and amount-mismatch tests. Run the suite and report.
```

### I5 — History and oversight

```text
Read docs/design/05-passenger-wireframes.md, docs/design/06-operator-admin-wireframes.md, and docs/design/11-api-contract-design.md. Implement booking list, booking detail by ID and PNR with ownership checks, the ticket page, operator occupancy and manifest, and admin booking search behind the documented roles. Add booking authorization negative tests. Run the suite and report.
```

### I6 — Hardening and end-to-end quality

```text
Read docs/design/17-security-and-privacy-design.md, docs/design/18-observability-and-audit-design.md, and docs/design/19-test-strategy.md. Implement rate limits, CORS and header hardening, audit-event emission inside business transactions, metrics and alerts, secrets scanning, WCAG 2.1 AA checks, 360px verification, and the end-to-end booking test against the SSLCommerz sandbox. Fix findings; do not expand scope. Run all suites and report.
```

---

## 6. Reusable prompt template

Use this only for work not covered by Steps 0-22. Keep every field filled.

```text
You are [role] for the Railway Express Tickets platform.

Context: read [exact docs and design artifacts].
Task: [one deliverable].
Deliverable: [file path] containing [numbered sections].
Constraints:
- Approved scope only; the exclusion list in docs/design/DESIGN_PROMPTS.md §2 applies.
- Trace every decision to a document ID; mark anything unresolved BLOCKED with its decision ID.
- No code unless the prompt is an implementation prompt.
- Stop when the artifact is complete; do not start follow-up work.
Done when: [testable conditions].
```

---

## 7. Design exit criteria

The design is ready for implementation only when all of these are true:

1. Every conflict in §3 is resolved and recorded, or explicitly waived with an owner's name.
2. Every PRD FR and NFR maps to a design section (Step 22 traceability).
3. Every screen maps to endpoints that exist in the API contract.
4. Every endpoint has request/response schemas, error codes, authorization, and idempotency notes.
5. The seat-allocation mechanism has a written proof that the last-seat race produces exactly one winner.
6. The payment flow has a written proof that duplicate callbacks and retries produce exactly one confirmation.
7. The email flow has a written proof that provider failure cannot change booking state.
8. Accessibility and 360px behavior are specified for every core screen, not just asserted.
9. No excluded feature appears in any artifact.
10. The first implementation slice is unambiguous enough for a developer to start without asking a design question.
