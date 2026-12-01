# System Architecture — Railway Ticket Booking Platform

- **Status:** Draft for review
- **Sources:** `docs/PRD.md` v0.2, `docs/BUSINESS_RULES.md` v0.1, `docs/DOMAIN_MODEL.md` v0.1, `docs/DATABASE_DESIGN.md` v0.1
- **Version:** 0.1
- **Last updated:** 2026-11-29
- **Diagram:** [`docs/diagrams/system-architecture.mmd`](diagrams/system-architecture.mmd)

---

## 1. Scope and constraints

The MVP is a simple-to-medium product: search and book, accounts, payments, and transactional email. There is **no cancellation, refund, waitlist, seat class, or per-person ticket limit**. Every trip exposes **100 seats**. Inventory is **segment-based** per the database design (DB-01).

Three roles exist: **passenger**, **operator**, **admin**. Currency is **BDT (Bangladeshi Taka)**.

The architecture is a **split architecture**:
- **Frontend (`client/`)**: Next.js App Router for passenger booking, operator console, and admin management.
- **Backend API (`server/`)**: Express.js with TypeScript structured as a clean modular backend with strict bounded contexts, native MongoDB driver with ACID transactions, Better Auth for authentication, and SSLCommerz for payment processing.

---

## 2. Architectural style

### 2.1 Why a split architecture (`client/` and `server/`)

| Driver | Consequence |
|--------|-------------|
| Separation of concerns | Clear boundary between UI rendering (Next.js) and domain business logic/transactions (Express API). |
| Independent evolution | Frontend UX and backend API endpoints can be developed, tested, and deployed independently. |
| Clean auth integration | Better Auth server instance mounted directly in Express (`server/`) with lightweight client SDK (`better-auth/react`) in Next.js (`client/`). |
| SSLCommerz integration | Payment session initiation, SSLCommerz IPN POST receiver, and server-to-server validation API calls are cleanly encapsulated in the backend payment module. |
| Strong consistency needs | Seat holds and payment confirmations span several MongoDB collections within multi-document ACID transactions using the native MongoDB driver. |

### 2.2 Directory structure

```text
railway-express-tickets/
├── client/                     # Frontend: Next.js (App Router, React, Tailwind CSS)
│   ├── src/
│   │   ├── app/                # Route pages (search, trips, checkout, bookings, operator, admin)
│   │   ├── components/         # Interactive UI (seat map, countdown timer, forms)
│   │   └── lib/                # Better Auth client, API fetch client, helpers
│   ├── package.json
│   └── tsconfig.json
├── server/                     # Backend: Express.js + TypeScript REST API
│   ├── src/
│   │   ├── modules/            # Clean business modules
│   │   │   ├── identity/       # Better Auth server configuration & role authorization
│   │   │   ├── inventory/      # Stations, trains, routes, trips, segment seats
│   │   │   ├── booking/        # Holds, booking lifecycle, passenger details, PNR
│   │   │   ├── payment/        # SSLCommerz adapter, hosted session, IPN webhook, validation
│   │   │   ├── notification/   # Transactional email outbox & worker
│   │   │   └── audit/          # Append-only audit logging
│   │   ├── shared/             # Errors, UnitOfWork, validation schemas, logger, DB connection
│   │   └── index.ts            # Express app entrypoint & route mounting
│   ├── package.json
│   └── tsconfig.json
└── docs/                       # Specifications, business rules, and architecture docs
```

### 2.3 Module boundaries inside Backend API (`server/`)

The Express backend is divided into business modules with their own domain, application, infrastructure, and HTTP routing layers. Modules do not read each other's collections directly; they call public application services or ports.

```mermaid
flowchart LR
    Identity["Identity & Access (Better Auth)"]
    Inventory["Inventory"]
    Booking["Booking & Holds"]
    Payment["Payments (SSLCommerz)"]
    Notification["Notifications"]
    Audit["Audit"]

    Inventory --> Audit
    Identity --> Audit
    Booking --> Inventory
    Booking --> Notification
    Booking --> Audit
    Payment -->|implements gateway port| Booking
    Payment --> Notification
    Payment --> Audit
```

`Payment` implements the payment gateway port that `Booking` defines; `Booking` never imports `Payment`. When SSLCommerz verifies an IPN or validation response, `Payment` calls `Booking` application service to confirm the booking in a transaction.

---

## 3. System context

| Actor / system | Interaction |
|----------------|-------------|
| **Passenger** | Searches trips, selects seats on interactive seat map, holds seats, pays via SSLCommerz, views tickets. |
| **Operator** | Manages trains, routes, trips, fares; views segment occupancy and trip bookings. |
| **Admin** | Manages stations and user roles; full operator rights. |
| **SSLCommerz Gateway** | Hosted checkout, redirect callbacks (Success, Fail, Cancel), IPN webhook, Validation API. |
| **Email provider** | Sends verification, confirmation, and password-reset emails (e.g. Resend). |
| **Vercel / Cloud Host** | Hosts Next.js frontend (`client/`); hosts Express backend API (`server/`). |
| **MongoDB Atlas** | Primary datastore; replica set for multi-document ACID transactions. |

**Trust boundaries:** The browser is untrusted; all authorization is checked on the Express backend via session tokens. SSLCommerz callbacks and IPNs are verified via server-to-server call to the SSLCommerz Validation API. Database access is restricted to the backend service.

---

## 4. Frontend architecture (`client/`)

### 4.1 Rendering model

- **Next.js App Router** with React Server Components (RSC) and Client Components.
- Client Components handle interactive surfaces: seat selection grid, hold timer countdown, checkout forms, filters, and Better Auth client states.
- Server Components and Client Components fetch data from the Express backend API (`process.env.NEXT_PUBLIC_API_URL`) using a typed API client with `credentials: "include"` for session cookie forwarding.
- Authentication state is managed via `better-auth/react` (`createAuthClient`), providing reactive hooks (`useSession`, `signIn`, `signUp`, `signOut`).
- Dynamic rendering for availability and checkout pages; no caching of transient seat states.

### 4.2 Frontend route map (`client/src/app`)

| Area | Routes | Purpose / Components |
|------|--------|----------------------|
| Public | `/`, `/search`, `/trips/[id]` | Trip search, schedule inspection, interactive seat availability grid. |
| Auth | `/register`, `/login`, `/verify-email`, `/reset-password` | Better Auth UI forms with validation. |
| Passenger | `/checkout/[bookingId]`, `/bookings`, `/bookings/[pnr]` | Passenger details entry, seat hold timer, SSLCommerz redirect launcher, ticket view. |
| Operator | `/operator/trains`, `/operator/routes`, `/operator/trips`, `/operator/occupancy` | Train management, route creation, trip scheduling, segment occupancy viewer. |
| Admin | `/admin/stations`, `/admin/users` | Station maintenance, user role assignment (`passenger`, `operator`, `admin`). |

### 4.3 State and data flow

- Search criteria live in URL search params (`?from=...&to=...&date=...`) for shareable search results.
- Seat selection is maintained in client state until the hold API is invoked.
- When `POST /api/v1/bookings` succeeds, the backend reserves the seat segments for 10 minutes and returns the booking record with `holdExpiresAt`.
- The checkout page displays a live synchronized countdown. If the hold expires or a `409 SEAT_CONFLICT` occurs, the user is notified with specific seat numbers and prompted to reselect.

---

## 5. Backend architecture (`server/`)

### 5.1 Module catalog

| Module | Owns | Responsibilities | Depends on |
|--------|------|------------------|------------|
| **Identity & Access** | `users`, `sessions`, `accounts`, `verifications` | Better Auth server configuration, session verification middleware, role authorization policies (`passenger`, `operator`, `admin`). | Audit |
| **Inventory** | `stations`, `trains`, `routes`, `trips`, `seats` | Stations, trains, route versions, trip scheduling with 100 seats, segment availability calculations, atomic seat segment claims and releases. | Audit |
| **Booking & Holds** | `bookings` (passengers embedded) | Hold creation, passenger detail attachment, PNR generation, booking lifecycle transitions, ownership verification. | Inventory, Notifications, Audit |
| **Payments** | `payments` | SSLCommerz session creation, hosted payment redirect, IPN webhook handling, SSLCommerz validation API verification, reconciliation. | Booking, Notifications, Audit |
| **Notifications** | `email_deliveries` | Transactional email outbox (verification, ticket confirmation), email dispatcher with retry backoff. | Audit |
| **Audit** | `audit_events` | Append-only logging of critical state mutations. | — |
| **Shared kernel** | — | UnitOfWork, MongoDB client, domain errors, result types, validation schemas, logger. | — |

### 5.2 Layering inside each module

| Layer | Responsibility | Rules |
|-------|----------------|-------|
| **Domain** | Entities, value objects, domain invariants, business rules. | Pure TypeScript; no I/O, no framework dependencies. |
| **Application** | Use cases, transaction orchestration, port interfaces. | Orchestrates domain and repository operations; owns `UnitOfWork`. |
| **Infrastructure** | Native MongoDB repositories, SSLCommerz adapter, email adapter. | Implements application ports; handles external I/O. |
| **HTTP** | Express routers, controllers, request validation (Zod), auth middleware. | Thin layer mapping HTTP to use cases and error envelopes. |

### 5.3 API conventions

- Base paths:
  - Auth endpoints: `/api/auth/*` (handled by Better Auth Express handler).
  - Business endpoints: `/api/v1/*`.
  - Payment gateway callbacks: `/api/v1/payments/sslcommerz/*`.
  - Health checks: `/api/health`.
- CORS configured for the Next.js frontend origin with `credentials: true`.
- Consistent JSON response envelope:
  - Success: `{ success: true, data: ... }`
  - Error: `{ success: false, error: { code, message, details?, requestId } }`
- `Idempotency-Key` header on hold creation and payment requests.

**Core endpoints**

| Method | Path | Purpose |
|--------|------|---------|
| ALL | `/api/auth/*` | Better Auth routes (signup, signin, signout, session, verification). |
| GET | `/api/v1/trips?from=&to=&date=` | Search trips with seat availability for segment. |
| GET | `/api/v1/trips/:id` | Trip details and stop schedule. |
| GET | `/api/v1/trips/:id/seats?from=&to=` | Real-time seat segment availability. |
| POST | `/api/v1/bookings` | Create seat hold (10 min TTL) with `Idempotency-Key`. |
| PATCH | `/api/v1/bookings/:id/passengers` | Save passenger traveller details. |
| POST | `/api/v1/bookings/:id/payments` | Initiate SSLCommerz hosted checkout session. |
| POST | `/api/v1/payments/sslcommerz/success` | SSLCommerz success return callback. |
| POST | `/api/v1/payments/sslcommerz/fail` | SSLCommerz fail return callback. |
| POST | `/api/v1/payments/sslcommerz/cancel` | SSLCommerz cancel return callback. |
| POST | `/api/v1/payments/sslcommerz/ipn` | SSLCommerz Instant Payment Notification (IPN) webhook. |
| GET | `/api/v1/bookings` | List authenticated passenger's bookings. |
| GET | `/api/v1/bookings/:id` | Booking details by ID or PNR (enforcing ownership/roles). |
| POST | `/api/v1/operator/trains` | Create a train (Operator/Admin). |
| POST | `/api/v1/operator/routes` | Create a route version with stops (Operator/Admin). |
| POST | `/api/v1/operator/trips` | Create a dated trip and initialize 100 seats (Operator/Admin). |
| GET | `/api/v1/operator/trips/:id/occupancy` | Occupancy breakdown by segment (Operator/Admin). |
| POST | `/api/v1/admin/stations` | Create a railway station (Admin). |
| PATCH | `/api/v1/admin/users/:id/role` | Update user role (Admin). |
| POST | `/api/v1/bookings` | Create a hold. |
| PATCH | `/api/v1/bookings/:id/passengers` | Save passenger details. |
| POST | `/api/v1/bookings/:id/payments` | Create a checkout session. |
| GET | `/api/v1/bookings` | List the passenger's bookings. |
| GET | `/api/v1/bookings/:id` | Booking detail (owner, operator, admin). |
| POST | `/api/v1/operator/trains` | Create a train. |
| POST | `/api/v1/operator/routes` | Create a route version. |
| POST | `/api/v1/operator/trips` | Create a trip and its 100 seats. |
| GET | `/api/v1/operator/trips/:id/occupancy` | Occupancy per segment. |
| POST | `/api/v1/admin/stations` | Create a station. |
| PATCH | `/api/v1/admin/users/:id/role` | Assign a role. |
| POST | `/api/webhooks/payments` | Gateway callback. |
| GET | `/api/cron/*` | Scheduled jobs. |
| GET | `/api/health` | Liveness and database check. |

### 5.5 Concurrency and idempotency

- Seat claims use the conditional segment update from the database design, inside a transaction for multi-seat holds.
- A conflict returns `409 SEAT_CONFLICT` with the unavailable seat numbers.
- A hold retry with the same `Idempotency-Key` returns the existing booking.
- Payment creation is idempotent per booking and key.
- Webhook replays are no-ops through the unique provider reference.
- No optimistic UI is treated as confirmation; only the server response is authoritative.

---

## 6. Data architecture

- **MongoDB Atlas**, replica set required for transactions.
- Collections and indexes follow `docs/DATABASE_DESIGN.md`.
- **Segment inventory** lives on `seats.segments[]`; the application never caches availability.
- Transactions use snapshot read concern and majority write concern.
- The Mongo client is created once per process and reused across invocations; pool size is tuned to Atlas limits.
- Read/write concerns: majority for booking and payment writes; local reads are acceptable for non-critical dashboards, but booking reads use the primary.
- **No Redis, no search engine, no queue** in the MVP. The outbox is a MongoDB collection.
- Schema validators and indexes are applied by an idempotent setup script, not on every cold start.
- Backups and point-in-time recovery are Atlas responsibilities.

**Session collection extension:** the database design does not yet include `sessions`. Server-side sessions require it, so the database design must be extended before implementation (U-ARCH-21; session policy in U-ARCH-06).

---

## 7. Authentication (Better Auth)

### 7.1 Approach

Authentication is powered by **Better Auth** (`better-auth`) on the Express backend with its native MongoDB adapter. It provides email/password registration, password hashing (Argon2id/scrypt), email verification tokens, session management, secure HTTP-only cookie handling, and user role management (`passenger`, `operator`, `admin`).

The Next.js frontend interacts with Better Auth via the official client SDK (`@better-auth/react` / `better-auth/client`).

### 7.2 Backend integration & middleware

- Better Auth instance configured in `server/src/modules/identity/auth.ts`:
  - Mounted on Express: `app.all("/api/auth/*", toNodeHandler(auth))`
  - MongoDB adapter configured with native MongoDB database connection
  - User schema extended with a `role` field (`passenger`, `operator`, `admin`)
- Session resolution middleware:
  - Extracts session from incoming request cookies via `auth.api.getSession({ headers: req.headers })`
  - Attaches `req.user` and `req.session` to the Express request
  - Enforces `emailVerified: true` before allowing seat holds or bookings

### 7.3 Frontend integration

- Initialized in `client/src/lib/auth-client.ts`:
  ```ts
  import { createAuthClient } from "better-auth/react";
  export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
  });
  ```
- React hooks (`useSession`, `signIn.email`, `signUp.email`, `signOut`) power login/register dialogs and profile headers.
- Route protection in Next.js middleware and React Server Components checking authentication and roles before rendering protected views.

---

## 8. Authorization

### 8.1 Model

Role-Based Access Control (RBAC) combined with object-level ownership checks in Express middleware and application services.

### 8.2 Permission matrix

| Action | Guest | Passenger | Operator | Admin |
|--------|:-----:|:---------:|:--------:|:-----:|
| Search trips / view seats | Yes | Yes | Yes | Yes |
| Create hold / pay | No | Own account (verified) | No | No |
| View booking | No | Own only | All trips | All |
| Manage trains/routes/trips/fares | No | No | Yes | Yes |
| View segment occupancy | No | No | Yes | Yes |
| Manage stations | No | No | No | Yes |
| Manage users/roles | No | No | No | Yes |
| Cancel/refund | No | No | No | No |

### 8.3 Enforcement rules

- Express route handlers run an `authenticate` middleware followed by `requireRole("operator" | "admin")` for privileged routes.
- Object-level ownership: Passengers can only retrieve bookings where `booking.userId === session.userId`.
- Safe error codes: Return `401 Unauthorized` for missing/invalid session, `403 Forbidden` for role mismatch, and `404 Not Found` for resources the caller does not own.

---

## 9. Payment integration (SSLCommerz)

### 9.1 Architecture and port definition

`Booking` defines a `PaymentGatewayPort` implemented by `SSLCommerzPaymentAdapter` in the Payments module:
- `initiateSession(booking: Booking, customer: CustomerInfo): Promise<{ redirectUrl: string, tranId: string }>`
- `validateTransaction(valId: string): Promise<SSLCommerzValidationResult>`
- `queryTransaction(tranId: string): Promise<SSLCommerzQueryResult>`

### 9.2 SSLCommerz workflow

```mermaid
sequenceDiagram
    actor P as Passenger
    participant FE as Next.js (client/)
    participant API as Express API (server/)
    participant B as Booking Module
    participant SSL as SSLCommerz Gateway
    participant DB as MongoDB Atlas

    P->>FE: Select seats & initiate checkout
    FE->>API: POST /api/v1/bookings (Idempotency-Key)
    API->>B: createHold(seats, tripId)
    B->>DB: ACID transaction: claim seat segments + create booking
    DB-->>B: committed
    API-->>FE: 201 Created (bookingId, holdExpiresAt)

    P->>FE: Click "Pay with SSLCommerz"
    FE->>API: POST /api/v1/bookings/:id/payments
    API->>SSL: POST /gwprocess/v4/api.php (store_id, total_amount, tran_id, callbacks)
    SSL-->>API: 200 OK (GatewayPageURL)
    API-->>FE: { redirectUrl: GatewayPageURL }
    FE->>SSL: Redirect passenger browser to GatewayPageURL
    P->>SSL: Complete payment (bKash, Nagad, Cards, etc.)

    par IPN Webhook (Asynchronous)
        SSL->>API: POST /api/v1/payments/sslcommerz/ipn (val_id, tran_id)
        API->>SSL: GET /validator/api/validationserverAPI.php (val_id verification)
        SSL-->>API: { status: "VALID", amount, currency }
        API->>DB: ACID transaction: confirm payment, booking, seats, email outbox
        DB-->>API: committed
        API-->>SSL: 200 OK
    and Browser Return (POST redirect)
        SSL->>API: POST /api/v1/payments/sslcommerz/success (val_id, tran_id)
        API->>SSL: Server validation (if not already processed by IPN)
        API-->>FE: HTTP 302 Redirect to /bookings/confirmation?pnr=...
        FE-->>P: Render confirmed ticket page
    end
```

### 9.3 Verification & consistency rules

1. **Server-to-Server Validation**:
   - The backend NEVER trusts raw POST payload status alone. Every success callback or IPN triggers a validation request to SSLCommerz `validationserverAPI.php` with `val_id`, `store_id`, and `store_passwd`.
   - The response must have `status === "VALID" || status === "VALIDATED"`.
   - The response `amount` and `currency` must strictly equal the booking's `totalMinor` and `"BDT"`.
2. **Atomic Booking Confirmation**:
   - When validation succeeds, a MongoDB multi-document transaction executes:
     - Sets payment status to `succeeded` and records `valId`, `bankTranId`, `cardType`.
     - Sets booking status to `confirmed`, sets `pnr` (unique 8-character code), sets `confirmedAt`.
     - Updates all held segments on the trip's `seats` from `held` to `booked` (clearing `holdExpiresAt`).
     - Inserts a `queued` booking confirmation email into `email_deliveries`.
     - Appends a `booking.confirmed` record to `audit_events`.
3. **Idempotency & Replay Protection**:
   - `tranId` is unique per payment attempt.
   - `valId` is indexed with a partial unique index on `payments`. If duplicate callbacks or IPNs arrive, the transaction is recognized as already completed and acknowledged cleanly.
4. **Late Payment Handling**:
   - If a valid payment arrives after the 10-minute hold window expired, the payment is recorded in `payments` as `succeeded`, but the booking is NOT auto-confirmed if seats were claimed by others. It is flagged for administrative review (U-ARCH-11).

---

## 10. Background jobs

Jobs run as Vercel Cron invocations of protected route handlers. They are idempotent, batched, and short-lived. No external calls are made inside a database transaction.

| Job | Schedule | Work | Idempotency |
|-----|----------|------|-------------|
| **Expire holds** | Every minute | Find overdue `pending_payment` bookings; release their seat segments and mark them expired. | Booking status guard; per-booking transaction. |
| **Dispatch email** | Every minute | Claim `queued` deliveries, send through the provider, record success or retry. | Atomic claim `queued → sending`; lease timeout for stuck sends. |
| **Reconcile payments** | Every 5 minutes | Poll the gateway for pending payments older than a threshold; apply the result. | Provider reference uniqueness; booking state guard. |
| **Advance trips** | Every 5 minutes | `scheduled → departed → completed` based on time. | Time and status guards; idempotent updates. |
| **Cleanup tokens/sessions** | Continuous | TTL indexes remove expired auth tokens and sessions. | TTL is cleanup only; validity is checked in code. |

**Operational rules**

- Cron requests require a shared secret header; unauthenticated calls are rejected.
- Batch size and runtime are bounded; a job that cannot finish leaves the rest for the next run.
- Job failures are logged with the job name and request id; repeated failures alert.
- No job sends email or calls the gateway inside a transaction.
- Vercel plan cron frequency and duration limits are unresolved (U-ARCH-09).

---

## 11. Logging and observability

### 11.1 Application logs

- Structured JSON logs with: timestamp, level, request id, route, method, status, duration, actor id, error code.
- Redact passwords, tokens, cookies, authorization headers, email addresses, phone numbers, and names.
- Log identifiers (booking id, trip id, payment reference) rather than personal data.
- Vercel captures logs; a log drain is optional for retention.

### 11.2 Audit trail

- Business-significant changes write `audit_events` in the same transaction as the change.
- Actions include booking confirmed, role changed, trip created, route superseded, payment recorded, and hold expired.
- Audit records contain actor id, action, entity type/id, and minimal metadata; no PII.
- Audit is append-only; no update or delete path is exposed.

### 11.3 Metrics and alerts

Minimum signals:

- HTTP error rate and p95 latency.
- Seat conflict rate (`409 SEAT_CONFLICT`).
- Payment success/failure rate and webhook failures.
- Email queue depth and failure rate.
- Hold expiry volume and job lag.
- Database connection and transaction retry rates.

Alerting is unresolved (U-ARCH-08). Sentry or an equivalent is the lean for error tracking.

---

## 12. Error handling

### 12.1 Taxonomy

| Class | Example | HTTP | Client behavior |
|-------|---------|------|-----------------|
| Validation | Missing passenger name, bad date | 400 | Field-level messages. |
| Unauthenticated | No or expired session | 401 | Redirect to login. |
| Forbidden | Passenger calls an operator route | 403 | Safe message; no retry. |
| Not found | Unknown trip, or a booking the actor may not see | 404 | Empty state. |
| Conflict | Seat taken, hold expired, duplicate payment | 409 | Refresh and reselect / show status. |
| Rate limited | Too many login attempts | 429 | Retry after a delay. |
| Dependency | Gateway or email provider unavailable | 502/503 | Retry with backoff. |
| Internal | Unexpected failure | 500 | Generic message + request id. |

### 12.2 Rules

- Domain errors carry stable codes; the HTTP layer maps them to status codes and safe messages.
- Unexpected errors are logged with the request id and stack trace server-side only.
- Responses never include database errors, stack traces, secrets, or other users' data.
- Webhooks return `2xx` only after the confirmation transaction commits. A failed commit returns `5xx` so the gateway retries. Invalid signatures return `4xx` without processing.
- Client Components use error boundaries and inline form errors; Server Components use `error` and `not-found` boundaries.
- A failed email never fails a confirmed booking; it is retried asynchronously.

---

## 13. Deployment and operations

### 13.1 Topology

- **Frontend (`client/`)**: Next.js deployed on **Vercel**.
- **Backend API (`server/`)**: Express.js + TypeScript service deployed on Node.js runtime (Render / Railway / Vercel Serverless / Container host).
- **Database**: **MongoDB Atlas** replica set (for multi-document ACID transactions).
- **Payment Gateway**: SSLCommerz sandbox / production environment.
- **Email Service**: Transactional provider (e.g. Resend).
- **Scheduled Jobs**: Internal worker or cron-triggered endpoints protected with `CRON_SECRET`.

### 13.2 Environments

| Environment | Purpose | Data |
|-------------|---------|------|
| Local | Development | Local Mongo or dedicated Atlas dev cluster; SSLCommerz sandbox. |
| Preview | Per-PR review | Isolated preview database; SSLCommerz sandbox. |
| Production | Live | Production Atlas cluster; SSLCommerz live store. |

### 13.3 Configuration

Environment variables (names only):

- **Client (`client/.env.local`)**:
  - `NEXT_PUBLIC_API_URL` — Base URL of the Express backend API.
- **Server (`server/.env`)**:
  - `PORT`, `NODE_ENV`
  - `MONGODB_URI` — Connection string to MongoDB replica set.
  - `CLIENT_URL` — Allowed origin for CORS and session cookies.
  - `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` — Better Auth secret key and backend URL.
  - `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_SANDBOX` — SSLCommerz gateway credentials.
  - `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` — Email provider config.
  - `CRON_SECRET` — Shared secret for triggering background jobs.

Secrets live strictly in server environment settings; none are committed or exposed to the client bundle.

### 13.4 Database setup

- Indexes, partial unique indexes, TTL indexes, and `$jsonSchema` validators are applied by an idempotent setup script run manually or in CI.
- No schema migration runs on cold start.
- Application deploys are backward-compatible with the current schema; destructive changes require a staged migration.
- Atlas backups and point-in-time recovery are enabled.

### 13.5 Runtime

- Express server initializes MongoDB client once and reuses connection pools.
- Short transactions: external HTTP calls (to SSLCommerz or email APIs) never happen inside database transactions.
- Health check: `/api/health` verifies database connectivity and server status.

### 13.6 Network and access

- Atlas requires TLS and a least-privilege database user.
- CORS restricted to `CLIENT_URL` with `credentials: true`.
- SSLCommerz IPN endpoints open to SSLCommerz server IPs, verified via the Validation API.

### 13.7 Rollback

- Instant frontend rollback on Vercel.
- Backend rollback via deployment platform version switching.
- Database changes are additive and backward-compatible.

---

## 14. Security summary

- All traffic over TLS (HTTPS).
- Passwords hashed with Argon2id/scrypt via Better Auth; never logged.
- Session cookies `HttpOnly`, `Secure`, `SameSite=Lax`.
- Server-side authorization on every protected action; object-level ownership checks.
- Input validation at every boundary using Zod schemas.
- Payment security: No card numbers or banking credentials ever touch the application server; hosted checkout on SSLCommerz with server-to-server Validation API checks.
- Secrets only in environment configuration.
- PII redacted from logs; audit stores identifiers, not personal data.
- Rate limits on auth, hold, and payment endpoints.
- Security headers: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Frame-Ancestors`.

---

## 15. Major architectural decisions

| ID | Decision | Status | Rationale |
|----|----------|--------|-----------|
| AD-01 | Split architecture (`client/` and `server/`) | **Approved** | Clear separation of UI (Next.js) from transactional backend domain (Express.js + TypeScript). |
| AD-02 | Next.js App Router for frontend (`client/`) | **Approved** | Modern React Server Components + Client interactive surfaces (seat map, countdown). |
| AD-03 | MongoDB Atlas replica set | **Approved** | Native document model and multi-document ACID transactions. |
| AD-04 | Native MongoDB driver with typed repositories | **Approved** | Precise control over conditional updates, `arrayFilters`, and transactions without ODM friction. |
| AD-05 | Segment inventory on `seats.segments[]` | **Approved** | Enables resale of seats on disjoint legs; atomic per-seat document allocation. |
| AD-06 | Better Auth (`better-auth`) with MongoDB adapter | **Approved** | Comprehensive auth framework handling registration, password hashing, sessions, verification tokens, and roles. |
| AD-07 | RBAC plus object ownership in policy layer | **Approved** | Three-role model (`passenger`, `operator`, `admin`) and strict owner-only access. |
| AD-08 | SSLCommerz hosted checkout in BDT | **Approved** | Dominant payment gateway for Bangladesh Railway; supports bKash, Nagad, cards, and bank transfer with IPN and server validation. |
| AD-09 | Transactional outbox for email | **Approved** | Email failure must not roll back a confirmed booking. |
| AD-10 | Express background worker / cron routes | **Approved** | Sweeper for expired holds, email dispatcher, payment reconciliation. |
| AD-11 | Structured logs plus database audit events | **Approved** | Operational debugging and business traceability. |
| AD-12 | Client Components for interactive forms; typed API fetch | **Approved** | Clear client-server contract over REST JSON. |
| AD-13 | No cache for seat availability | **Approved** | Correctness over speed; real-time segment seat reads. |
| AD-14 | Single region, single cluster | **Approved** | Simplicity; latency acceptable for Bangladesh market. |
| AD-15 | Shared validation schemas at the boundary | **Approved** | Prevents invalid input reaching domain logic. |
| AD-16 | Stable error codes and one error envelope | **Approved** | Predictable clients and safe error messages. |

---

## 16. Key decisions & unresolved questions

| ID | Question | Impact | Status / Decision |
|----|----------|--------|-------------------|
| U-ARCH-01 | Application stack and structure | Whole codebase | **Approved:** Split architecture with Next.js (`client/`) and Express.js (`server/`). |
| U-ARCH-02 | Database and data-access layer | Schema access and tests | **Approved:** MongoDB Atlas replica set with native driver. |
| U-ARCH-03 | Payment provider | Checkout, callbacks, reconciliation | **Approved:** SSLCommerz (hosted checkout, IPN, validation API, BDT). |
| U-ARCH-04 | Choose the email provider | Deliverability | **Lean:** Resend. |
| U-ARCH-05 | Auth approach | Session and password design | **Approved:** Better Auth (`better-auth`) with MongoDB adapter. |
| U-ARCH-06 | Session lifetime and rotation | Security | 30-day absolute, rotate on login, revoke on reset (handled by Better Auth). |
| U-ARCH-07 | Rate-limiting mechanism | Abuse protection | Express rate-limiter middleware. |
| U-ARCH-08 | Error tracking and alerting | Incident response | Sentry plus server structured logs. |
| U-ARCH-09 | Cron frequency | Job latency | 1 minute for hold expiration/email; 5 minutes for payment reconciliation. |
| U-ARCH-10 | Approve segment-based inventory | Core booking behavior | **Approved:** Segment-based seat inventory. |
| U-ARCH-11 | Payment success after hold expiry | Charged passenger without seat | Record payment, flag for manual review, no auto-confirm if seats lost. |
| U-ARCH-12 | Deactivating a trip with confirmed bookings | Booking integrity | Forbid deactivation while confirmed bookings exist. |
| U-ARCH-13 | Operator sees all trips or assigned trips | Permission scope | All trips (single operator). |
| U-ARCH-14 | Log and audit retention | Storage and compliance | Retain booking and audit data. |
| U-ARCH-15 | UI library and design system | Frontend delivery | Tailwind CSS + accessible primitives. |
| U-ARCH-20 | PNR format and generation | Ticket identity | 8 uppercase alphanumerics, server-generated. |

---

## 17. Traceability

| PRD requirement | Architecture element |
|-----------------|----------------------|
| FR-1 to FR-4 (search) | Inventory module, trip search indexes, public routes. |
| FR-5 to FR-9 (accounts) | Identity module, sessions, verification and reset tokens. |
| FR-10 to FR-19 (booking) | Booking module, segment seat allocation, hold expiry job, PNR. |
| FR-20 to FR-23 (payments) | Payments module, gateway port, webhook, reconciliation. |
| FR-24 to FR-27 (email) | Notifications module, outbox, cron dispatcher. |
| FR-28 to FR-34 (operator/admin) | Inventory and Identity modules, policy layer, operator/admin routes. |
| NFR-1 to NFR-3 (correctness) | Transactions, unique indexes, conditional seat updates. |
| NFR-4 to NFR-6 (security) | Server-side auth, policy checks, secrets, redaction. |
| NFR-7 to NFR-8 (performance/reliability) | Indexed reads, single region, bounded transactions. |
| NFR-9 (email) | Outbox, retries, provider adapter. |
| NFR-10 to NFR-11 (accessibility/responsive) | Frontend route map and UX rules. |
| NFR-12 to NFR-13 (maintainability/deploy) | Modular monolith, one Vercel deployment. |
