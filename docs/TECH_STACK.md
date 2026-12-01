# Recommended Technology Stack & Trade-offs

- **Status:** Proposed for approval
- **Sources:** `docs/PRD.md`, `docs/BUSINESS_RULES.md`, `docs/DOMAIN_MODEL.md`, `docs/DATABASE_DESIGN.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/API_SPECIFICATION.md`
- **Last updated:** 2026-11-29

> This document recommends concrete, compatible technologies for the approved split architecture (`client/` + `server/`), Better Auth, MongoDB Atlas, and SSLCommerz, along with key trade-offs. No packages have been installed.

---

## 1. Stack Summary

| Area | Recommended Choice | Key Alternatives Considered |
|------|--------------------|-----------------------------|
| **Frontend (`client/`)** | Next.js 15 (App Router), React 19, Tailwind CSS v4, Lucide Icons | React + Vite SPA |
| **Backend (`server/`)** | Node.js 22 LTS, Express 5 (or 4.x), `cors`, `helmet`, `express-rate-limit`, `pino` | Fastify, NestJS |
| **Language** | TypeScript 5.x (`strict: true`) | JavaScript + JSDoc |
| **Database & Driver** | MongoDB Atlas (Replica Set) + Official `mongodb` Node.js driver | Mongoose ODM, Prisma |
| **Authentication** | `better-auth` + `better-auth/adapters/mongodb` + `better-auth/react` | Custom JWT/sessions, Passport.js |
| **Validation** | `zod` (request, query, params, env, external responses) | Joi, Valibot, Class-Validator |
| **API Documentation** | `docs/API_SPECIFICATION.md` + `@asteasolutions/zod-to-openapi` + `@scalar/express-api-reference` | Swagger JSDoc, Postman-only |
| **Payment Integration** | SSLCommerz REST API via typed `fetch` adapter (or `sslcommerz-lts` wrapped behind port) | Stripe, raw `axios` |
| **Email Delivery** | `resend` behind `EmailProviderPort` + MongoDB outbox | Nodemailer + SMTP, SendGrid |
| **Testing** | `vitest`, `supertest`, `mongodb-memory-server` (ReplSet), `@playwright/test` | Jest, Cypress |
| **Linting & Formatting** | ESLint 9 (flat config) + Prettier | Biome |
| **Deployment** | Vercel (`client/`), Railway or Render (`server/`), MongoDB Atlas | Express on Vercel Serverless, AWS ECS |

---

## 2. Detailed Recommendations & Trade-offs

### 2.1 Next.js Frontend (`client/`)
- **Recommendation:** **Next.js (App Router)** with **React**, **TypeScript**, **Tailwind CSS**, and **Lucide React** (plus minimal accessible primitives such as Radix UI / shadcn-style headless components for dialogs, selects, and focus management).
- **Why it fits:**
  - Matches approved architecture (`SYSTEM_ARCHITECTURE.md` §4).
  - App Router supports clean URL-driven search (`/search?from=DA&to=CTG&date=...`), dynamic Server Components for SEO-friendly public trip pages, and isolated Client Components for the 100-seat map and 10-minute hold countdown.
  - Tailwind CSS enables fast mobile-first styling down to `360px` width (NFR-11) and consistent WCAG 2.1 AA focus/contrast states (NFR-10).
- **Trade-offs:**
  - *Next.js App Router vs. Vite SPA:* Next.js adds SSR/RSC complexity (managing `credentials: "include"` across Server/Client boundaries when talking to an external Express API), whereas a Vite SPA is simpler for pure client-side fetching. However, Next.js gives better initial load performance, shareable SSR search pages, and native Vercel deployment.
  - *Minimal primitives vs. heavy component library (MUI/AntD):* Tailwind + lightweight accessible primitives keep the client bundle small and avoid styling conflicts, at the cost of writing slightly more markup for tables/forms.

### 2.2 Node.js + Express Backend (`server/`)
- **Recommendation:** **Node.js 22 LTS** with **Express** (`express` v5 or v4.21+ with async error handling), **`cors`**, **`helmet`**, **`express-rate-limit`**, **`pino`** + **`pino-http`** for structured JSON logging, and **`node-cron`** (or protected `/api/cron/*` routes).
- **Why it fits:**
  - Matches approved split architecture (`server/`).
  - Express 5 natively forwards rejected promises from `async` route handlers to the error middleware, eliminating `try/catch` boilerplate.
  - `helmet` and `cors` (`origin: CLIENT_URL`, `credentials: true`) enforce security headers and cross-origin Better Auth cookie transport.
  - `pino` provides fast structured JSON logging with built-in field redaction (`redact: ["req.headers.cookie", "*.password", "*.token", "*.email"]`) required by NFR-5 and `SYSTEM_ARCHITECTURE.md` §11.1.
- **Trade-offs:**
  - *Express vs. Fastify:* Fastify has slightly higher raw throughput and built-in JSON schema serialization, but Express has the largest ecosystem, straightforward Better Auth mounting (`toNodeHandler(auth)`), and lower onboarding friction. Throughput is not a bottleneck for 100-seat trips.
  - *Express vs. NestJS:* NestJS enforces DI/decorators and adds heavy boilerplate; our modular clean-architecture folders (`domain`, `application`, `infrastructure`, `http`) achieve strict module boundaries without framework lock-in.

### 2.3 TypeScript
- **Recommendation:** **TypeScript 5.x** with `"strict": true`, `"noUncheckedIndexedAccess": true`, and **`tsx`** for local development execution.
- **Why it fits:**
  - Satisfies `AGENTS.md` ("Write clean, maintainable TypeScript. Prefer explicit types at boundaries") and NFR-12.
  - `noUncheckedIndexedAccess` prevents subtle `undefined` bugs when indexing `trip.stops[i]` or `seat.segments[i]`.
- **Trade-offs:**
  - Strict mode requires explicit narrowing on array lookups and external inputs, slightly slowing initial prototyping while preventing entire classes of runtime `TypeError`s in booking/segment math.

### 2.4 MongoDB & Data Access Layer
- **Recommendation:** **MongoDB Atlas (Replica Set)** with the **official `mongodb` Node.js driver** (no ODM).
- **Why it fits:**
  - Matches `SYSTEM_ARCHITECTURE.md` AD-04 and `DATABASE_DESIGN.md`.
  - Segment-based seat locking requires atomic conditional updates using `arrayFilters` (e.g., claiming segments `0..2` only when all are `available` or expired `held`) inside multi-document ACID transactions (`session.withTransaction`).
  - The native driver gives full, predictable control over `readConcern: "snapshot"`, `writeConcern: "majority"`, partial unique indexes, and `$jsonSchema` collection validators.
- **Trade-offs:**
  - *Native `mongodb` driver vs. Mongoose:* Mongoose adds schema hooks, hydration overhead, and awkward TypeScript types around `ClientSession` and complex `arrayFilters`. With the native driver, we write explicit repository classes and Zod/BSON mappers—slightly more boilerplate per collection, but zero magic and 100% control over transaction boundaries and queries.
  - *Replica Set requirement:* Multi-document transactions do not work on a standalone `mongod`. Both local dev/CI (Docker or `mongodb-memory-server`) and production (Atlas) must run as a replica set.

### 2.5 Authentication — Better Auth
- **Recommendation:** **`better-auth`** (`better-auth/node` with `toNodeHandler`, `better-auth/adapters/mongodb`, and `better-auth/react` on the client).
- **Why it fits:**
  - Handles registration, password hashing, email verification tokens, password resets, and revocable HTTP-only cookie sessions out of the box.
  - `additionalFields` cleanly adds `role` (`"passenger" | "operator" | "admin"`, `input: false` so users cannot self-assign roles) to the `users` collection.
  - Integrates directly with the native MongoDB `Db` instance—no ORM required.
- **Trade-offs:**
  - *Cross-origin cookies in split deployment:* Because `client/` (e.g. `app.example.com` or `localhost:3000`) and `server/` (e.g. `api.example.com` or `localhost:5000`) are on different origins/ports, cookies require careful `SameSite`, `Secure`, `Domain`, and CORS (`credentials: true`) configuration. In production, hosting frontend and API under sibling subdomains (e.g. `www.domain.com` and `api.domain.com`) with `crossSubDomainCookies` avoids third-party cookie blocking in modern browsers.
  - *Database schema ownership:* Better Auth owns `users`, `sessions`, `accounts`, `verifications`. Custom domain logic must read `users` via Better Auth or typed read queries rather than altering Better Auth's core fields.

### 2.6 Validation
- **Recommendation:** **`zod`** across both `server/` and `client/`.
- **Why it fits:**
  - Single runtime validator + static TypeScript type inference (`z.infer<typeof Schema>`).
  - Validates Express request `body`, `query`, `params` (with `.strict()` to reject unknown fields), environment variables at server startup, and external SSLCommerz API responses.
  - Can also validate `client/` forms (e.g. with `react-hook-form` + `@hookform/resolvers/zod`).
- **Trade-offs:**
  - *Zod vs. Joi:* Joi lacks first-class TypeScript type inference. Zod's bundle size is slightly larger than Valibot, which is negligible on the server and minor on the client.

### 2.7 API Documentation
- **Recommendation:** Maintain [`docs/API_SPECIFICATION.md`](file:///Users/macmini/projects-programming-hero/railway-express-tickets/docs/API_SPECIFICATION.md) as the source-of-truth contract, and generate an interactive **OpenAPI 3.1** spec directly from backend Zod schemas using **`@asteasolutions/zod-to-openapi`** served via **`@scalar/express-api-reference`** at `/api/docs` (non-production or protected).
- **Why it fits:**
  - Prevents documentation drift: changing a Zod validation schema automatically updates the OpenAPI spec.
  - Scalar renders a clean, modern interactive UI from OpenAPI JSON with minimal setup.
- **Trade-offs:**
  - *Zod-to-OpenAPI vs. Swagger JSDoc comments:* JSDoc comments rot quickly and duplicate Zod rules. Generating OpenAPI from Zod requires registering routes in a central registry, adding small boilerplate per endpoint in exchange for guaranteed contract accuracy.

### 2.8 Payment Integration — SSLCommerz
- **Recommendation:** Custom **`SSLCommerzPaymentAdapter`** implementing `PaymentGatewayPort` using Node's native **`fetch`** (with explicit `AbortSignal.timeout`) against SSLCommerz REST endpoints, validated by **Zod** schemas.
- **Why it fits:**
  - SSLCommerz's API is simple HTTP form/JSON endpoints:
    - Session Init: `POST /gwprocess/v4/api.php`
    - Order Validation: `GET /validator/api/validationserverAPI.php`
    - Transaction Query / Refund: `GET /validator/api/merchantTransIDvalidationAPI.php` & `refundAPI.php`
  - Using native `fetch` + Zod avoids relying on unmaintained third-party community wrappers (`sslcommerz-lts` has dated dependencies and lacks TypeScript types) while keeping full control over timeouts, error mapping (`502 GATEWAY_ERROR`), and PII redaction.
- **Trade-offs:**
  - *Direct `fetch` adapter vs. `sslcommerz-lts` npm package:* Direct `fetch` requires ~100 lines of adapter code to format form-encoded init payloads and parse responses, but gives strict TypeScript types, zero extra dependencies, and clean unit testing via mocked `fetch`.

### 2.9 Testing
- **Recommendation:**
  - **Unit & Integration:** **`vitest`** + **`supertest`** + **`mongodb-memory-server`** (configured in `MongoMemoryReplSet` mode so multi-document ACID transactions execute realistically in tests).
  - **End-to-End & Accessibility:** **`@playwright/test`** (with `@axe-core/playwright` for WCAG 2.1 AA checks and `360px` mobile viewport tests).
- **Why it fits:**
  - `AGENTS.md` requires tests for booking rules, seat availability, pricing, cancellation/finality, and authorization.
  - `MongoMemoryReplSet` allows testing real `409 SEAT_CONFLICT` concurrency races, hold expiry, and atomic payment confirmation without needing a live Atlas cluster in CI.
  - Vitest runs TypeScript natively with fast watch mode and zero Babel/ts-jest friction.
- **Trade-offs:**
  - *`mongodb-memory-server` vs. Docker MongoDB:* `mongodb-memory-server` downloads a MongoDB binary on first run (~100MB, cached in CI) and needs no external daemon, making `npm test` self-contained. Docker Compose with a single-node replica set is a good alternative if CI runners restrict binary downloads.

### 2.10 Deployment & Operations
- **Recommendation:**
  - **Frontend (`client/`):** **Vercel** (native Next.js hosting, preview deployments, edge TLS).
  - **Backend (`server/`):** **Railway** or **Render** (managed persistent Node.js service) — **preferred over Vercel Serverless** for `server/`.
  - **Database:** **MongoDB Atlas** (Replica Set, M0 for dev/staging, M10+ for production with automated backups & PITR).
  - **Email:** **Resend** (`resend` SDK) with verified sending domain.
- **Why persistent Node.js (`Railway`/`Render`) for `server/` over Vercel Serverless:**
  - **Connection Pooling:** Persistent Node.js keeps a single warm MongoDB connection pool across requests, avoiding cold-start connection spikes against Atlas.
  - **Background Sweepers:** The MVP requires 1-minute hold-expiry and email-outbox dispatchers (`SYSTEM_ARCHITECTURE.md` §10). A persistent Express process can run `node-cron` (or accept external cron triggers) without serverless cold-start/execution-duration limits.
  - **SSLCommerz Timeouts:** Server-to-server validation and IPN handling are predictable without serverless timeout truncation.
- **Trade-offs:**
  - *Two hosting dashboards (Vercel + Railway/Render) vs. all-on-Vercel:* Slightly more deployment setup (two `.env` configs, CORS/cookie domain alignment), but eliminates serverless MongoDB pool exhaustion and cron limitations.

---

## 3. Dependency Policy Check

Per `AGENTS.md` ("Avoid unnecessary dependencies and abstractions. Solve the problem with what is already there"):
- **No ODM** (use `mongodb` directly).
- **No Redis / BullMQ** (use MongoDB `email_deliveries` outbox + `pending_payment` sweeper).
- **No Redux / Zustand** on client (URL search params + React Server Components + local component state).
- **No heavy SSLCommerz wrapper** (use native `fetch` + Zod behind `PaymentGatewayPort`).
