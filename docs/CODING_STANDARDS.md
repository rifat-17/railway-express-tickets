# Coding Standards — Railway Ticket Booking Platform

- **Status:** Proposed for approval
- **Sources:** `AGENTS.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/DATABASE_DESIGN.md`, `docs/API_SPECIFICATION.md`, `docs/TECH_STACK.md`
- **Last updated:** 2026-11-29

> All code in `client/` and `server/` must adhere to these standards alongside [`AGENTS.md`](file:///Users/macmini/projects-programming-hero/railway-express-tickets/AGENTS.md).

---

## 1. TypeScript Standards

- **Strict compiler settings:** Both `client/tsconfig.json` and `server/tsconfig.json` must enable:
  - `"strict": true`
  - `"noUncheckedIndexedAccess": true`
  - `"noImplicitOverride": true`
  - `"isolatedModules": true`
- **No `any`:** Never use `any` or `@ts-ignore`. Use `unknown` and narrow with Zod or type guards.
- **Explicit boundary types:** All exported functions, application service methods, repository methods, and HTTP handlers must declare explicit parameter and return types.
- **Type-only imports:** Use `import type { ... }` for types to keep runtime bundles clean.
- **Discriminated unions over loose booleans:** Model states explicitly (e.g., `BookingStatus = "pending_payment" | "confirmed" | "failed" | "expired"`).

---

## 2. Backend Module & Layering Rules (`server/`)

Each business module under `server/src/modules/<module>/` (`identity`, `inventory`, `booking`, `payment`, `notification`, `audit`) follows 4 strict layers:

```text
http/            -> Express routers, controllers, Zod request validation, auth middleware
application/     -> Use cases, transaction boundaries (UnitOfWork), port interfaces
domain/          -> Pure entities, value objects, invariants (NO I/O, NO Express/Mongo imports)
infrastructure/  -> MongoDB repositories, SSLCommerz adapter, Resend adapter
```

### Mandatory Boundary Rules
1. **Dependency direction:** `http -> application -> domain`. `infrastructure` implements interfaces (ports) defined in `application`. `domain` depends on nothing external.
2. **No cross-module database access:** A module must **never** import another module's repository or directly query another module's MongoDB collection. Cross-module communication goes through public `application` services or ports (e.g., `Payment` calls `Booking` via port/service; `Booking` never imports `Payment`).
3. **Thin HTTP layer:** Express route handlers only parse/validate input, resolve the authenticated actor, invoke one application use case, and serialize the response envelope. Zero business logic in controllers.
4. **Shared kernel (`server/src/shared/`):** Contains only cross-cutting primitives (`AppError`, `UnitOfWork`, MongoDB client, logger, common Zod schemas, money/time helpers). Do not turn `shared/` into a dumping ground for domain logic.

---

## 3. Input Validation & Boundary Safety

- **Validate every external input:** HTTP `body`, `query`, `params`, headers (`Idempotency-Key`), environment variables at server boot, and external HTTP responses (SSLCommerz Validation API).
- **Reject unknown fields:** Use `.strict()` on Zod request body schemas so unexpected fields (e.g., `role`, `status`, `totalMinor`) are rejected with `400 VALIDATION_ERROR`.
- **Server authority:**
  - Never accept `fareMinor`, `totalMinor`, `currency`, `userId`, or `paymentStatus` from the client.
  - Always compute `totalMinor = trip.fareMinor * seatNumbers.length` on the server from the database record.
  - Always verify SSLCommerz callbacks via the backend-to-SSLCommerz Validation API (`val_id`) before confirming a booking.

---

## 4. Error Handling & API Response Envelopes

### 4.1 Uniform Envelopes
All `/api/v1/*` endpoints must return the exact envelopes defined in [`docs/API_SPECIFICATION.md`](file:///Users/macmini/projects-programming-hero/railway-express-tickets/docs/API_SPECIFICATION.md):
- **Success:** `{ success: true, data, meta? }`
- **Error:** `{ success: false, error: { code, message, details?, requestId } }`

### 4.2 Typed Domain & Application Errors
- Throw typed `AppError` subclasses (e.g., `SeatConflictError` -> `409 SEAT_CONFLICT`, `HoldExpiredError` -> `409 HOLD_EXPIRED`, `ForbiddenError` -> `403 FORBIDDEN`) from `domain/` and `application/`.
- Map all errors in a single centralized Express error-handling middleware.
- **Never leak internals:** Never send raw MongoDB errors, stack traces, or internal file paths in HTTP responses. Log full error details server-side with `requestId` only.

---

## 5. Database, Transactions & Concurrency (`mongodb`)

- **Native driver & typed collections:** Access collections via typed `Collection<DocumentType>` wrappers; avoid `any` in filter or update queries.
- **ACID Transactions via `UnitOfWork`:**
  - Multi-document mutations (creating holds, confirming payments, expiring holds, creating a trip + 100 seats) must run inside `unitOfWork.withTransaction(async (session) => { ... })`.
  - Pass `session` explicitly to every repository method participating in the transaction.
  - Use `readConcern: "snapshot"` and `writeConcern: "majority"` for booking and payment transactions.
- **No external I/O inside transactions:** Never call SSLCommerz, Resend, or any external HTTP service inside a MongoDB transaction. Fetch/validate externally first, then open the transaction to persist state.
- **Logical expiry over cleanup jobs:** Every seat availability and hold-claim query must treat a `held` segment with `holdExpiresAt <= now` as available, even if the background expiry sweeper has not run yet (`BUSINESS_RULES.md` BR-H-11).
- **Idempotency & duplicate safety:**
  - Honor `Idempotency-Key` on hold creation (`(userId, idempotencyKey)`) and payment initiation (`(bookingId, idempotencyKey)`).
  - Rely on MongoDB partial unique indexes (`pnr`, `tranId`, `valId`, `{ bookingId, status: "succeeded" }`) as the final database-level guard against double-booking and replay attacks.
- **Money & Time representations:**
  - Store money strictly as integer minor units (`Poisha`) in `int` fields (`fareMinor`, `totalMinor`, `amountMinor`). Never use floating-point arithmetic on currency.
  - Store all timestamps as UTC `Date` objects; store `serviceDate` as `"YYYY-MM-DD"` strings.

---

## 6. Authentication & Authorization

- **Backend enforcement only:** Every protected Express route must apply `requireAuth` (resolving the session via `auth.api.getSession({ headers: req.headers })`) and role middleware (`requireRole(...)`). Never rely on frontend route guards for security.
- **Fresh role checks:** Read `user.role` from the active Better Auth / `users` lookup on each request; never trust client-supplied role claims.
- **Email verification gate:** Booking and hold endpoints must enforce `user.emailVerified === true` (`403 EMAIL_NOT_VERIFIED`).
- **Object-level ownership:** Application services must verify resource ownership (e.g., `booking.userId.equals(actor.id)` for passengers). Return `403 FORBIDDEN` or `404 NOT_FOUND` per `API_SPECIFICATION.md` when unauthorized.

---

## 7. Security, Secrets & Logging

- **No secrets in code:** All credentials (`MONGODB_URI`, `BETTER_AUTH_SECRET`, `SSLCOMMERZ_STORE_PASSWD`, `EMAIL_API_KEY`, `CRON_SECRET`) must be loaded from environment variables and validated at startup with Zod. Never commit `.env` files or expose server secrets via `NEXT_PUBLIC_*`.
- **Structured logging & PII redaction:**
  - Use the structured `pino` logger with `requestId`, `route`, `method`, `status`, and `durationMs`.
  - **Never log PII or secrets:** Redact `password`, `token`, `cookie`, `authorization`, `email`, `phone`, passenger `name`, and `store_passwd`. Log entity IDs (`bookingId`, `tripId`, `tranId`) instead.
- **Audit trail:** Write `audit_events` inside the same `UnitOfWork` transaction as the business mutation (`booking.confirmed`, `role.changed`, `trip.created`, `payment.refunded`), storing actor/entity IDs without PII.

---

## 8. Frontend Standards (`client/`)

- **Server vs. Client Components:** Default to React Server Components. Add `"use client"` only at leaf interactive boundaries (seat map, hold countdown timer, auth/checkout forms, filters).
- **Typed API client:** Centralize backend calls in `client/src/lib/api/` with `credentials: "include"`, request/response Zod parsing or shared DTO types, and consistent handling of `401` (redirect to login) and `409 SEAT_CONFLICT` (refresh seat grid and prompt reselection—never silently substitute seats).
- **No sensitive client storage:** Never store auth tokens, PNR passenger lists, or PII in `localStorage` or `sessionStorage`.
- **Accessibility & Responsiveness:**
  - All interactive controls (especially the 100-seat selection grid) must support keyboard navigation, visible focus rings, `aria-label` attributes, and WCAG 2.1 AA contrast.
  - All booking and search layouts must work cleanly from `360px` mobile width upward.

---

## 9. Code Style, Testing & Git Hygiene

- **Small, single-purpose functions:** Keep functions concise with shallow nesting and early returns. Extract shared helpers rather than duplicating logic.
- **Comments & docstrings:** Add concise JSDoc comments on exported services, ports, and domain functions. Comment *why* (e.g., concurrency invariants or SSLCommerz quirks), not *what*.
- **Mandatory tests for critical logic:** Every PR touching business logic must include tests covering:
  - Seat segment overlap and availability math
  - Concurrent hold race conditions (`409 SEAT_CONFLICT`)
  - Hold expiry and logical release
  - Pricing (`seats × fareMinor`) and BDT amount verification
  - Payment idempotency (duplicate IPN / callback replay)
  - Authorization boundaries (`401`, `403`, ownership checks)
- **Scope discipline:** Keep changes strictly scoped to the assigned task. Do not refactor, reformat, or rename unrelated files.
