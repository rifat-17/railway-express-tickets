# Database Design — MongoDB

- **Status:** Draft for review
- **Sources:** `docs/PRD.md` v0.2, `docs/BUSINESS_RULES.md` v0.1, `docs/DOMAIN_MODEL.md` v0.1
- **Version:** 0.1
- **Last updated:** 2026-11-29
- **Diagram:** [`docs/diagrams/database-relationships.mmd`](diagrams/database-relationships.mmd)

> **Decision note — segment-based inventory.** This design follows the explicit instruction to prioritize **segment-based seat inventory**. It refines the domain model's single `Seat.status` into per-segment state and supersedes business rules **BR A-03**, **BR A-07**, and the whole-trip lean in **U-03**. This is a scope and policy change that needs sign-off before implementation (see DB-01 in §11).

---

## 1. Design goals

1. Sell the same seat on non-overlapping legs of a trip.
2. Hold seats temporarily and release them automatically.
3. Make double-booking impossible, including overlapping segment ranges.
4. Use MongoDB atomicity where it is sufficient and transactions where it is not.
5. Keep the schema small enough to operate on a single replica set behind Vercel.

**Deployment assumption:** MongoDB Atlas (or any replica set). Multi-document transactions do not work on a standalone `mongod` `[ASSUMPTION DB-14]`.

---

## 2. Conventions

| Concern | Choice | Reason |
|---------|--------|--------|
| IDs | `ObjectId` | Native, index-friendly, generated client-side for idempotent retries. |
| References | Store `ObjectId` fields; no database foreign keys | MongoDB has no FKs. Integrity is enforced by transactions and validators. |
| Times | BSON `Date`, UTC | Consistent with the domain model. |
| Service date | `string` `YYYY-MM-DD` | Avoids timezone drift for a date without a time. |
| Money | `int` minor units (`fareMinor`, `totalMinor`, `amountMinor`) | No floating-point errors. `int` covers the MVP fare range. |
| Currency | ISO-4217 `string` | One currency per deployment. |
| Enums | Lowercase `string` with a `$jsonSchema` enum | Readable and validated. |
| Deletes | Soft (`status` / `active`) | Bookings, payments, and audit history must survive. |
| Denormalization | Only immutable snapshots and bounded arrays | Avoid update anomalies. |

### 2.1 BSON type mapping

| JSON-ish type | BSON type | Used for |
|---------------|-----------|----------|
| string | `string` | Emails, codes, names, enums, PNR. |
| number (integer) | `int` | Seat numbers, ages, money, counts. |
| boolean | `bool` | `active`. |
| date | `date` | Timestamps and scheduled times. |
| object id | `objectId` | `_id` and references. |
| array | `array` | Stops, passengers, segments, seat numbers. |
| object | `object` | Snapshots, embedded documents. |
| null | `null` | Optional timestamps and references. |

### 2.2 Validation settings

Every collection is created with `validationLevel: "strict"` and `validationAction: "error"`. Cross-document and cross-field rules that `$jsonSchema` cannot express are enforced inside the transactions in §8.

---

## 3. Collection map

| Collection | Purpose | Key uniqueness | Growth |
|------------|---------|----------------|--------|
| `users` | Accounts, profiles, and roles (Better Auth) | `email` | Users |
| `sessions` | Active user sessions (Better Auth) | `token` | Sessions |
| `accounts` | User credentials / passwords (Better Auth) | `(providerId, accountId)` | Accounts |
| `verifications` | Email verification & password reset tokens (Better Auth) | `(identifier, value)` | Short-lived |
| `stations` | Reference data | `code` | Small |
| `trains` | Physical/service assets | `number` | Small |
| `routes` | Versioned path templates with embedded stops | `(trainId, version)`; one active per train | Small |
| `trips` | Dated runs with fare and stop snapshot | `(trainId, departureAt)` | One per service date |
| `seats` | 100 seat documents per trip with segment state | `(tripId, seatNumber)` | 100 × trips |
| `bookings` | Holds and confirmed reservations | `pnr`; `(userId, idempotencyKey)` | Bookings |
| `payments` | SSLCommerz gateway attempts & verification | `tranId`; `valId` (unique partial); one success per booking | Attempts |
| `email_deliveries` | Transactional email outbox | None (indexed by status) | Emails |
| `audit_events` | Append-only change log | None | Events |

---

## 4. Collection definitions

### 4.1 `users` (Better Auth)

**Purpose:** identity, role, and verification state managed by Better Auth.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `name` | string | yes | 1–120 chars. |
| `email` | string | yes | Lowercase, trimmed, valid email pattern, unique. |
| `emailVerified` | bool | yes | Default `false`. Verification required before booking. |
| `image` | string \| null | no | URL or null. |
| `role` | string | yes | `passenger` \| `operator` \| `admin`. Default `passenger`. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ email: 1 }` **unique**.
- `{ role: 1 }`.

**Relationships**
- 1:N `sessions.userId`.
- 1:N `accounts.userId`.
- 1:N `bookings.userId`.
- 1:N `email_deliveries.userId`.
- 1:N `audit_events.actorUserId` (optional actor).

---

### 4.2 `sessions`, `accounts` & `verifications` (Better Auth)

#### 4.2.1 `sessions`
**Purpose:** active user sessions managed by Better Auth.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `userId` | objectId | yes | References `users._id`. |
| `token` | string | yes | Unique session token hash. |
| `expiresAt` | date | yes | Expiration timestamp. |
| `ipAddress` | string \| null | no | Client IP. |
| `userAgent` | string \| null | no | Client User-Agent. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ token: 1 }` **unique**.
- `{ userId: 1 }`.
- `{ expiresAt: 1 }` TTL cleanup.

#### 4.2.2 `accounts`
**Purpose:** credential storage managed by Better Auth.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `userId` | objectId | yes | References `users._id`. |
| `accountId` | string | yes | Account identifier (e.g. email). |
| `providerId` | string | yes | `"credential"` for email/password. |
| `password` | string | yes | Hashed password. Never logged or exposed. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ providerId: 1, accountId: 1 }` **unique**.
- `{ userId: 1 }`.

#### 4.2.3 `verifications`
**Purpose:** single-use tokens for email verification and password reset managed by Better Auth.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `identifier` | string | yes | Target (e.g. email). |
| `value` | string | yes | Token string/hash. |
| `expiresAt` | date | yes | Expiration timestamp. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ identifier: 1, value: 1 }` **unique**.
- `{ expiresAt: 1 }` TTL cleanup.

---

### 4.3 `stations`

**Purpose:** bookable places in the network.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `code` | string | yes | Uppercase, 2–10 alphanumerics, unique. |
| `name` | string | yes | 1–120 chars. |
| `city` | string | yes | 1–120 chars. |
| `active` | bool | yes | Default `true`. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ code: 1 }` **unique**.
- `{ active: 1, name: 1 }`.

**Relationships**
- 1:N embedded `routes.stops`.
- 1:N `bookings.boardingStationId` / `alightingStationId`.
- Historical bookings keep station names in `tripSnapshot`, so deactivation never breaks tickets.

**Validation rules**
- `code` pattern `^[A-Z0-9]{2,10}$`.
- Deactivation is a soft update, never a delete.

---

### 4.4 `trains`

**Purpose:** the physical/service asset with fixed capacity.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `number` | string | yes | Uppercase, unique. |
| `name` | string | yes | 1–120 chars. |
| `seatCapacity` | int | yes | Exactly `100` in the MVP. |
| `status` | string | yes | `active` \| `inactive`. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ number: 1 }` **unique**.
- `{ status: 1 }`.

**Relationships**
- 1:N `routes.trainId`.
- Trips carry a denormalized `trainId` (see DB-08).

**Validation rules**
- `seatCapacity` enum `[100]`.
- `number` 1–20 uppercase alphanumerics.

---

### 4.5 `routes`

**Purpose:** an immutable, versioned path template with ordered stops.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `trainId` | objectId | yes | References `trains._id`. |
| `version` | int | yes | Starts at 1; increments per train. |
| `status` | string | yes | `active` \| `superseded`. |
| `stops` | array | yes | Min 2 items; embedded `route_stops`. |
| `stops[].index` | int | yes | 0-based position; strictly increasing. |
| `stops[].stationId` | objectId | yes | References `stations._id`. |
| `stops[].code` | string | yes | Snapshot of station code. |
| `stops[].name` | string | yes | Snapshot of station name. |
| `stops[].offsetMinutes` | int | yes | ≥ 0; strictly increasing; first is 0. |
| `createdAt` | date | yes | Set once. |

**Indexes**
- `{ trainId: 1, version: 1 }` **unique**.
- `{ trainId: 1 }` **unique partial** with `{ status: "active" }` — at most one active route per train.
- `{ trainId: 1, status: 1 }`.

**Relationships**
- N:1 `trains`.
- Embeds route stops (bounded array).
- 1:N `trips.routeId`.

**Validation rules**
- `stops` min 2; no duplicate `stationId`; `offsetMinutes` strictly increasing; `index` equals array position.
- A route is immutable once a trip references it. Changing it means inserting a new version in a transaction that supersedes the old one.
- The partial unique index is the database guarantee of "one active route per train".

---

### 4.6 `trips`

**Purpose:** a dated, bookable run with a fare and a frozen stop schedule.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `routeId` | objectId | yes | References `routes._id`. |
| `trainId` | objectId | yes | Denormalized for search; must match `route.trainId`. |
| `serviceDate` | string | yes | `YYYY-MM-DD`. |
| `departureAt` | date | yes | Origin departure, UTC. |
| `arrivalAt` | date | yes | Final arrival, UTC. |
| `fareMinor` | int | yes | ≥ 0; one fare for all seats and segments. |
| `currency` | string | yes | ISO-4217, 3 uppercase letters. |
| `status` | string | yes | `scheduled` \| `departed` \| `completed` \| `deactivated`. |
| `seatCount` | int | yes | Exactly `100`. |
| `stops` | array | yes | Frozen copy of route stops with times. |
| `stops[].index` | int | yes | 0-based. |
| `stops[].stationId` | objectId | yes | Reference. |
| `stops[].code`, `name` | string | yes | Snapshot. |
| `stops[].offsetMinutes` | int | yes | ≥ 0, increasing. |
| `stops[].scheduledAt` | date | yes | `departureAt + offsetMinutes`. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on status change. |

**Indexes**
- `{ trainId: 1, departureAt: 1 }` **unique** — no duplicate departure for the same train at the same time.
- `{ departureAt: 1, status: 1 }` — search by date and state.
- `{ "stops.stationId": 1, departureAt: 1 }` — multikey search by origin/destination.
- `{ trainId: 1, serviceDate: 1 }`.

**Relationships**
- N:1 `routes`.
- N:1 `trains` (denormalized).
- 1:N `seats`.
- 1:N `bookings`.

**Validation rules**
- `seatCount` enum `[100]`; `fareMinor ≥ 0`; `status` enum.
- `stops` min 2; the last stop's `scheduledAt` equals `arrivalAt`.
- A trip cannot be created with `departureAt` in the past.
- Search checks that the origin stop index is less than the destination stop index; the index only narrows candidates.

---

### 4.7 `seats`

**Purpose:** the per-trip seat timeline. Each seat document holds one state per route segment.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `tripId` | objectId | yes | References `trips._id`. |
| `seatNumber` | int | yes | 1–100. |
| `segments` | array | yes | Length = `trip.stops.length - 1`. |
| `segments[].index` | int | yes | 0-based segment between stop `i` and `i+1`. |
| `segments[].status` | string | yes | `available` \| `held` \| `booked`. |
| `segments[].bookingId` | objectId \| null | no | Set for `held`/`booked`. |
| `segments[].holdExpiresAt` | date \| null | no | Set for `held`. |
| `version` | int | yes | Incremented on each allocation change. |
| `updatedAt` | date | yes | Last change. |

**Indexes**
- `{ tripId: 1, seatNumber: 1 }` **unique** — one document per seat per trip.
- `{ tripId: 1, "segments.bookingId": 1 }` — multikey, for release/confirm scans.

**Relationships**
- N:1 `trips`.
- Embeds segment states.
- Each segment state references at most one `bookings._id`.

**Validation rules**
- `seatNumber` 1–100; `segments` min 1; `index` ≥ 0; `status` enum.
- `held` requires `bookingId` and `holdExpiresAt`; `booked` requires `bookingId` and null `holdExpiresAt`; `available` requires both null. Enforced in the transaction.
- A held segment's `holdExpiresAt` equals the holding booking's `holdExpiresAt`.
- Segment indices must be exactly `0..stops.length-2`, with no gaps.

**Illustrative validator (configuration, not application code):**

```json
{
  "$jsonSchema": {
    "bsonType": "object",
    "required": ["tripId", "seatNumber", "segments", "version", "updatedAt"],
    "additionalProperties": false,
    "properties": {
      "_id": { "bsonType": "objectId" },
      "tripId": { "bsonType": "objectId" },
      "seatNumber": { "bsonType": "int", "minimum": 1, "maximum": 100 },
      "segments": {
        "bsonType": "array",
        "minItems": 1,
        "items": {
          "bsonType": "object",
          "required": ["index", "status"],
          "additionalProperties": false,
          "properties": {
            "index": { "bsonType": "int", "minimum": 0 },
            "status": { "enum": ["available", "held", "booked"] },
            "bookingId": { "bsonType": ["objectId", "null"] },
            "holdExpiresAt": { "bsonType": ["date", "null"] }
          }
        }
      },
      "version": { "bsonType": "int", "minimum": 0 },
      "updatedAt": { "bsonType": "date" }
    }
  }
}
```

---

### 4.8 `bookings`

**Purpose:** the hold and the confirmed reservation. Passengers and the trip snapshot are embedded.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Generated before the transaction for idempotent retries. |
| `pnr` | string \| null | no | Null until confirmed; uppercase 6–8 alphanumerics; unique when present. |
| `userId` | objectId | yes | References `users._id`. |
| `tripId` | objectId | yes | References `trips._id`. |
| `status` | string | yes | `pending_payment` \| `confirmed` \| `failed` \| `expired`. |
| `boardingStopIndex` | int | yes | 0-based; must be < `alightingStopIndex`. |
| `alightingStopIndex` | int | yes | 0-based; ≤ last stop index. |
| `boardingStationId` | objectId | yes | Reference. |
| `alightingStationId` | objectId | yes | Reference. |
| `seatNumbers` | array\<int\> | yes | 1–100 unique values, each 1–100. Source of truth for the hold. |
| `passengers` | array | no | 0 while pending; exactly `seatNumbers.length` at confirmation. |
| `passengers[].passengerId` | objectId | yes | Stable per passenger. |
| `passengers[].name` | string | yes | 1–120. |
| `passengers[].age` | int | yes | 0–120. |
| `passengers[].gender` | string | yes | 1–20; allowed values pending DB-10. |
| `passengers[].seatNumber` | int | yes | 1–100; must be in `seatNumbers`. |
| `contactEmail` | string | yes | Valid email; lowercase. |
| `contactPhone` | string | yes | 6–20 chars. |
| `fareMinorPerSeat` | int | yes | Locked at hold creation. |
| `totalMinor` | int | yes | `fareMinorPerSeat × seatNumbers.length`. |
| `currency` | string | yes | ISO-4217. |
| `holdExpiresAt` | date \| null | no | Set while `pending_payment`. |
| `confirmedAt` | date \| null | no | Set on confirmation. |
| `paymentId` | objectId \| null | no | The successful payment. |
| `tripSnapshot` | object | yes | Immutable ticket data. |
| `tripSnapshot.trainNumber` | string | yes | Snapshot. |
| `tripSnapshot.trainName` | string | yes | Snapshot. |
| `tripSnapshot.serviceDate` | string | yes | Snapshot. |
| `tripSnapshot.departureAt` | date | yes | Snapshot. |
| `tripSnapshot.arrivalAt` | date | yes | Snapshot. |
| `tripSnapshot.boarding` | object | yes | `{ code, name, scheduledAt }`. |
| `tripSnapshot.alighting` | object | yes | `{ code, name, scheduledAt }`. |
| `idempotencyKey` | string | yes | Client-supplied; unique per user. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on change. |

**Indexes**
- `{ pnr: 1 }` **unique partial** with `{ pnr: { $type: "string" } }`.
- `{ userId: 1, idempotencyKey: 1 }` **unique partial** with `{ idempotencyKey: { $type: "string" } }`.
- `{ userId: 1, createdAt: -1 }` — booking history.
- `{ tripId: 1, status: 1 }` — occupancy and operator views.
- `{ status: 1, holdExpiresAt: 1 }` **partial** with `{ status: "pending_payment" }` — expiry sweeper.
- `{ contactEmail: 1 }` — support lookup (P1).

**Relationships**
- N:1 `users`.
- N:1 `trips`.
- Embeds passengers.
- 1:N `payments`.
- 1:N `email_deliveries`.
- Allocates segment ranges on 1..N `seats`.

**Validation rules**
- `seatNumbers` unique; `passengers` count equals seat count at confirmation; each passenger's seat is in `seatNumbers`.
- `totalMinor = fareMinorPerSeat × seatNumbers.length`.
- `boardingStopIndex < alightingStopIndex`.
- `pnr` is set exactly when `status = confirmed`.
- `holdExpiresAt` is set while pending and cleared on terminal states.
- `confirmed`, `failed`, and `expired` are terminal; no cancellation path.

**Illustrative validator (configuration, not application code):**

```json
{
  "$jsonSchema": {
    "bsonType": "object",
    "required": ["userId", "tripId", "status", "boardingStopIndex", "alightingStopIndex",
                 "seatNumbers", "fareMinorPerSeat", "totalMinor", "currency",
                 "contactEmail", "contactPhone", "idempotencyKey", "tripSnapshot",
                 "createdAt", "updatedAt"],
    "properties": {
      "_id": { "bsonType": "objectId" },
      "pnr": { "bsonType": ["string", "null"], "pattern": "^[A-Z0-9]{6,8}$" },
      "userId": { "bsonType": "objectId" },
      "tripId": { "bsonType": "objectId" },
      "status": { "enum": ["pending_payment", "confirmed", "failed", "expired"] },
      "boardingStopIndex": { "bsonType": "int", "minimum": 0 },
      "alightingStopIndex": { "bsonType": "int", "minimum": 1 },
      "seatNumbers": {
        "bsonType": "array",
        "minItems": 1,
        "maxItems": 100,
        "uniqueItems": true,
        "items": { "bsonType": "int", "minimum": 1, "maximum": 100 }
      },
      "passengers": {
        "bsonType": "array",
        "maxItems": 100,
        "items": {
          "bsonType": "object",
          "required": ["passengerId", "name", "age", "gender", "seatNumber"],
          "properties": {
            "passengerId": { "bsonType": "objectId" },
            "name": { "bsonType": "string", "minLength": 1, "maxLength": 120 },
            "age": { "bsonType": "int", "minimum": 0, "maximum": 120 },
            "gender": { "bsonType": "string", "minLength": 1, "maxLength": 20 },
            "seatNumber": { "bsonType": "int", "minimum": 1, "maximum": 100 }
          }
        }
      },
      "fareMinorPerSeat": { "bsonType": "int", "minimum": 0 },
      "totalMinor": { "bsonType": "int", "minimum": 0 },
      "currency": { "bsonType": "string", "pattern": "^[A-Z]{3}$" },
      "contactEmail": { "bsonType": "string", "maxLength": 254 },
      "contactPhone": { "bsonType": "string", "minLength": 6, "maxLength": 20 },
      "idempotencyKey": { "bsonType": "string", "minLength": 1, "maxLength": 100 },
      "holdExpiresAt": { "bsonType": ["date", "null"] },
      "confirmedAt": { "bsonType": ["date", "null"] },
      "createdAt": { "bsonType": "date" },
      "updatedAt": { "bsonType": "date" }
    }
  }
}
```

---

### 4.9 `payments` (SSLCommerz)

**Purpose:** every SSLCommerz gateway attempt, with idempotent outcomes and server validation.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto or client-generated for retries. |
| `bookingId` | objectId | yes | References `bookings._id`. |
| `amountMinor` | int | yes | ≥ 0; in Poisha or minor integer units; must equal `booking.totalMinor`. |
| `currency` | string | yes | Fixed to `"BDT"`. |
| `status` | string | yes | `initiated` \| `pending` \| `succeeded` \| `failed`. |
| `provider` | string | yes | `"sslcommerz"`. |
| `tranId` | string | yes | Unique internal transaction ID passed to SSLCommerz. |
| `valId` | string \| null | no | SSLCommerz validation ID; unique partial when present. |
| `bankTranId` | string \| null | no | Bank transaction reference from SSLCommerz. |
| `cardType` | string \| null | no | Payment channel (e.g. `BKASH-BKash`, `NAGAD-Nagad`, `VISA-DBBL`). |
| `cardBrand` | string \| null | no | Mobile banking / card brand. |
| `idempotencyKey` | string | yes | Unique per booking. |
| `failureCode` | string \| null | no | Gateway error code or status reason on decline. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on status change. |

**Indexes**
- `{ tranId: 1 }` **unique** — SSLCommerz transaction reference.
- `{ valId: 1 }` **unique partial** with `{ valId: { $type: "string" } }` — prevents duplicate validation replay.
- `{ bookingId: 1 }` **unique partial** with `{ status: "succeeded" }` — at most one successful payment per booking.
- `{ bookingId: 1, idempotencyKey: 1 }` **unique**.
- `{ bookingId: 1, createdAt: 1 }`.

**Relationships**
- N:1 `bookings`.

**Validation rules**
- `status` enum; `amountMinor ≥ 0`; `currency` must be `"BDT"`.
- `succeeded` requires `valId` verified via SSLCommerz validation API.
- `amountMinor` and `currency` must match the booking; enforced in the confirmation transaction.
- Sensitive customer data (PINs, card numbers) is handled exclusively on SSLCommerz hosted checkout and never stored.

---

### 4.10 `email_deliveries`

**Purpose:** durable outbox for transactional email.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `userId` | objectId | yes | References `users._id`. |
| `bookingId` | objectId \| null | no | Set for booking confirmation. |
| `kind` | string | yes | `email_verification` \| `booking_confirmation` \| `password_reset`. |
| `recipient` | string | yes | Valid email at send time. |
| `status` | string | yes | `queued` \| `sending` \| `sent` \| `failed`. |
| `attempts` | int | yes | ≥ 0; default 0. |
| `lastError` | string \| null | no | Last failure summary. |
| `createdAt` | date | yes | Set once. |
| `updatedAt` | date | yes | Updated on attempt. |
| `sentAt` | date \| null | no | Set when sent. |

**Indexes**
- `{ status: 1, createdAt: 1 }` — worker polling.
- `{ userId: 1 }`.
- `{ bookingId: 1 }`.

**Relationships**
- N:1 `users`.
- N:1 `bookings` (optional).

**Validation rules**
- `kind` and `status` enums; `attempts ≥ 0`.
- A failed send never changes booking state; retries are bounded and then logged.

---

### 4.11 `audit_events`

**Purpose:** append-only record of significant changes.

| Field | Type | Req | Validation |
|-------|------|-----|------------|
| `_id` | objectId | yes | Auto. |
| `actorUserId` | objectId \| null | no | Null for system actions. |
| `action` | string | yes | e.g. `booking.confirmed`, `role.changed`, `trip.created`. |
| `entityType` | string | yes | Collection name. |
| `entityId` | objectId \| string | yes | Target identifier. |
| `metadata` | object | no | Minimal context; no personal data. |
| `createdAt` | date | yes | Set once. |

**Indexes**
- `{ entityType: 1, entityId: 1, createdAt: -1 }`.
- `{ actorUserId: 1, createdAt: -1 }`.

**Relationships**
- N:1 `users` (optional actor).

**Validation rules**
- No updates or deletes are exposed; the application role has insert/read only.
- `metadata` must not contain email, phone, name, or payment details.

---

## 5. Embedded documents

| Embedded in | Why embed | Bound | Why not a collection |
|-------------|-----------|-------|----------------------|
| `routes.stops` | Stops are always read with the route and order matters. | Typically < 50. | Avoids a join for every trip creation; atomic route insert. |
| `trips.stops` | Freezes the schedule used for segment indexing and ticket display. | Same as route. | Trips must not change when a route is versioned. |
| `bookings.passengers` | Passengers are only ever read with their booking. | 1–100. | One read produces a complete ticket; bounded under 16 MB. |
| `seats.segments` | The overlap check and state change must be atomic. | Stops − 1 (≤ ~50). | Per-segment documents would require multi-document locking for one seat. |
| `bookings.tripSnapshot` | Ticket data must survive route/fare changes. | Small. | Avoids joins and keeps history immutable. |

**Document size check:** 100 seats × ~50 segments is ~5,000 small objects per trip, but they are split across 100 seat documents, not one. A single seat document with 50 segments is a few KB.

---

## 6. Segment inventory mechanics

### 6.1 Indexing model

Stops are indexed `0..S-1` in travel order. **Segment `i`** is the leg between stop `i` and stop `i+1`, for `0 ≤ i ≤ S-2`. (The domain model's 1-based `sequence` maps to this 0-based `index` so it aligns with array positions.)

A booking from stop `b` to stop `a` (`b < a`) occupies segment indices:

```
[b, a)  →  b, b+1, …, a-1
```

Example with stops A(0), B(1), C(2), D(3):

| Booking | Segments | Compatible with A→C? |
|---------|----------|----------------------|
| A→C | 0, 1 | — |
| B→D | 1, 2 | No (shares 1) |
| A→B | 0 | No (shares 0) |
| C→D | 2 | Yes |

A seat can therefore have several bookings on disjoint legs. The seat document is the timeline for that seat.

### 6.2 Availability for a segment

Count seats with no conflicting state in the requested range:

```javascript
// Illustrative MongoDB query — not application code.
db.seats.countDocuments({
  tripId: tripId,
  segments: {
    $not: {
      $elemMatch: {
        index: { $in: segmentIndexes },
        $or: [
          { status: "booked" },
          { status: "held", holdExpiresAt: { $gt: now } }
        ]
      }
    }
  }
});
```

`segmentIndexes` is `[b, a)`. The `$gt: now` clause makes expired holds free without waiting for cleanup.

### 6.3 Claiming seats for a hold

One conditional `updateMany` claims all requested seats and all requested segments, or matches fewer documents:

```javascript
// Illustrative MongoDB operation — not application code.
const result = await db.seats.updateMany(
  {
    tripId: tripId,
    seatNumber: { $in: seatNumbers },
    segments: {
      $not: {
        $elemMatch: {
          index: { $in: segmentIndexes },
          $or: [
            { status: "booked" },
            { status: "held", holdExpiresAt: { $gt: now } }
          ]
        }
      }
    }
  },
  {
    $set: {
      "segments.$[s].status": "held",
      "segments.$[s].bookingId": bookingId,
      "segments.$[s].holdExpiresAt": expiresAt,
      updatedAt: now
    },
    $inc: { version: 1 }
  },
  { arrayFilters: [{ "s.index": { $in: segmentIndexes } }] }
);
// Require result.matchedCount === seatNumbers.length, else abort the transaction.
```

### 6.4 Confirming a payment

Move only this booking's held segments to booked:

```javascript
// Illustrative MongoDB operation — not application code.
const result = await db.seats.updateMany(
  {
    tripId: booking.tripId,
    seatNumber: { $in: booking.seatNumbers },
    segments: {
      $not: {
        $elemMatch: {
          index: { $in: segmentIndexes },
          $or: [
            { status: { $ne: "held" } },
            { bookingId: { $ne: booking._id } },
            { holdExpiresAt: { $lte: now } }
          ]
        }
      }
    }
  },
  {
    $set: {
      "segments.$[s].status": "booked",
      "segments.$[s].holdExpiresAt": null,
      updatedAt: now
    },
    $inc: { version: 1 }
  },
  { arrayFilters: [{ "s.index": { $in: segmentIndexes }, "s.bookingId": booking._id }] }
);
// Require result.matchedCount === booking.seatNumbers.length.
```

The confirmation transaction also guards `bookings.status = "pending_payment"` and `bookings.holdExpiresAt > now`. A payment that succeeds after expiry is recorded but not auto-confirmed; the policy is unresolved (DB-03).

### 6.5 Releasing expired or failed holds

```javascript
// Illustrative MongoDB operation — not application code.
await db.seats.updateMany(
  { tripId: booking.tripId, "segments.bookingId": booking._id },
  {
    $set: {
      "segments.$[s].status": "available",
      "segments.$[s].bookingId": null,
      "segments.$[s].holdExpiresAt": null,
      updatedAt: now
    },
    $inc: { version: 1 }
  },
  {
    arrayFilters: [
      { "s.bookingId": booking._id, "s.status": "held", "s.holdExpiresAt": { $lte: now } }
    ]
  }
);
```

### 6.6 Why double-booking is impossible

1. `{ tripId, seatNumber }` is unique, so there is exactly one seat document per seat per trip.
2. Any two overlapping bookings on the same seat share at least one segment index.
3. The claim query rejects the document if **any** target segment is `booked`, or `held` with an unexpired `holdExpiresAt`.
4. The claim is a single-document atomic update; concurrent claims on the same seat serialize at the document level.
5. A multi-seat hold runs inside a transaction; if any seat does not match, the whole hold aborts.
6. A booking's confirmation only succeeds if every target segment is still held by that booking. If the hold expired and was resold, the booking cannot be confirmed.

The unique index prevents duplicate seat documents; the conditional update prevents overlapping active segments; the transaction prevents partial holds. All three are needed.

---

## 7. Temporary holds and expiry

- A **hold is a booking in `pending_payment`** with `holdExpiresAt` and seat segments in `held`. There is no separate holds collection (domain DM-17).
- Default hold window: 10 minutes, configurable.
- Holds cannot be extended or revived.
- **Expiry is logical:** every availability and claim query treats `held` with `holdExpiresAt <= now` as free. Correctness never depends on a cleanup job.
- A **sweeper** (Vercel cron) marks overdue bookings `expired` and releases their segments in a transaction. It is cleanup, not the source of truth.
- A **TTL index is deliberately not used** on `bookings.holdExpiresAt`: TTL deletes documents, and a deleted booking loses its audit trail. TTL is used only for Better Auth token collections (`sessions.expiresAt`, `verifications.expiresAt`).
- If a sweeper and a payment confirmation race, both touch the booking and seat documents; MongoDB raises a write conflict and one transaction retries. The confirmation must re-check `status = pending_payment` and segment ownership.

---

## 8. Transactions and atomic operations

### 8.1 Transaction requirements

| Operation | Collections touched | Why a transaction |
|-----------|---------------------|-------------------|
| Create hold | `seats`, `bookings`, `audit_events` | All seats must be claimed or none; booking and audit must match. |
| Confirm payment | `payments`, `bookings`, `seats`, `email_deliveries`, `audit_events` | Payment, booking, seat state, and outbox must agree. |
| Expire hold | `bookings`, `seats`, `audit_events` | Release segments and close the booking atomically. |
| Create trip | `trips`, `seats`, `audit_events` | A trip without its 100 seats is invalid. |
| Register | `users`, `accounts`, `verifications` (via Better Auth) | Account and credentials must agree. |
| Role change | `users`, `audit_events` | Every privileged change is audited. |
| Webhook reconciliation | `payments`, `bookings`, `seats`, `email_deliveries`, `audit_events` | Same as confirmation, idempotently. |

Single-document operations that do **not** need a transaction:

- Creating or updating a payment attempt.
- Updating passenger details on a booking.
- Marking an email `sending`/`sent`.
- Inserting an audit event by itself.

### 8.2 Transaction settings

- Use `readConcern: "snapshot"` and `writeConcern: { w: "majority" }`.
- Retry on `TransientTransactionError` and `UnknownTransactionCommitResult`.
- Keep transactions short; do not call the payment gateway or email provider inside one.
- Pre-generate `_id` and `idempotencyKey` so a retried callback is safe.
- A transaction that touches 100 seat documents is acceptable; it is bounded by the 100-seat cap.

### 8.3 Idempotency

| Operation | Idempotency mechanism |
|-----------|-----------------------|
| Create hold | Unique `{ userId, idempotencyKey }` on `bookings`; return the existing booking on retry. |
| Payment attempt | Unique `{ bookingId, idempotencyKey }` on `payments`. |
| Webhook | Unique `providerReference` on `payments`; replay is a no-op. |
| Confirm | Partial unique `{ bookingId }` where `status = succeeded`; booking state guard. |
| Email | Duplicate sends are acceptable; ticket is idempotent by PNR. |

---

## 9. Critical consistency decisions

**D-01 — Segment state lives on the seat document.**
A seat is a timeline, not a boolean. Each segment carries its own status, booking reference, and hold expiry. This is the minimum change that enables segment reuse without a separate allocation collection.

**D-02 — One document per (trip, seat), not per (trip, seat, segment).**
Per-segment documents would make a range claim a multi-document operation and would still need a lock to prevent overlapping ranges. The per-seat document makes the overlap check and the state change a single atomic write.

**D-03 — Uniqueness plus a conditional update, not uniqueness alone.**
`{ tripId, seatNumber }` prevents duplicate seat rows, but it cannot prevent overlapping ranges. The `$not/$elemMatch` guard is what rejects overlaps. Both are required.

**D-04 — Multi-seat holds use transactions.**
A hold for N seats is all-or-nothing. The `updateMany` matched-count check plus a transaction guarantees that a conflict on seat 7 does not leave seats 1–6 held.

**D-05 — Expiry is evaluated by timestamp, not by a TTL deletion.**
TTL cannot update the booking or release segments atomically. Queries treat expired holds as free; the sweeper is only cleanup. This keeps correctness independent of cron timing.

**D-06 — One successful payment is a database constraint.**
The partial unique index on `{ bookingId }` where `status = "succeeded"` makes double confirmation impossible even under concurrent callbacks.

**D-07 — Booking snapshots are immutable.**
`tripSnapshot`, `fareMinorPerSeat`, and `totalMinor` are copied at hold time. A later route version, fare change, or station rename cannot alter an issued ticket.

**D-08 — Embed bounded, co-accessed data.**
Stops, passengers, segments, and the trip snapshot are always read with their parent and are bounded. Embedding removes joins from the hot path and makes each write atomic.

**D-09 — Money is integer minor units.**
No floating point. `fareMinor`, `totalMinor`, and `amountMinor` are `int`.

**D-10 — No hard deletes for business entities.**
Users, stations, trains, and trips are deactivated. Bookings and payments are never deleted. Audit events are append-only.

**D-11 — Denormalized `trainId` on trips.**
Trip search and operator views need the train without a `$lookup`. The value is validated against `route.trainId` at creation and is immutable afterward.

**D-12 — PNR uniqueness is a partial index.**
Pending bookings have no PNR. The unique partial index applies only to strings, so nulls do not collide. PNR generation retries on duplicate key.

**D-13 — Segment inventory changes the availability rule.**
The old trip-level formula `100 − holds − bookings` becomes per-segment. The trip-level count is now "seats available for this specific segment range", computed from seat documents.

**D-14 — No cancellation means `booked` is terminal.**
There is no release path from `booked`; only `held` can return to `available`. This keeps the seat timeline append-only after confirmation.

---

## 10. Index and constraint summary

| Collection | Index | Type | Enforces / serves |
|------------|-------|------|-------------------|
| `users` | `{ email: 1 }` | unique | One account per email |
| `users` | `{ role: 1 }` | normal | Role queries |
| `sessions` | `{ token: 1 }` | unique | Session lookup (Better Auth) |
| `sessions` | `{ expiresAt: 1 }` | TTL | Session cleanup |
| `accounts` | `{ providerId: 1, accountId: 1 }` | unique | Credential lookup (Better Auth) |
| `verifications` | `{ identifier: 1, value: 1 }` | unique | Token verification (Better Auth) |
| `verifications` | `{ expiresAt: 1 }` | TTL | Token cleanup |
| `stations` | `{ code: 1 }` | unique | Station code |
| `trains` | `{ number: 1 }` | unique | Train number |
| `routes` | `{ trainId: 1, version: 1 }` | unique | Route version |
| `routes` | `{ trainId: 1 }` where `status = active` | unique partial | One active route per train |
| `trips` | `{ trainId: 1, departureAt: 1 }` | unique | No duplicate departure for a train |
| `trips` | `{ "stops.stationId": 1, departureAt: 1 }` | multikey | Search |
| `seats` | `{ tripId: 1, seatNumber: 1 }` | unique | One seat document per seat |
| `seats` | `{ tripId: 1, "segments.bookingId": 1 }` | multikey | Confirm/release scans |
| `bookings` | `{ pnr: 1 }` where string | unique partial | PNR |
| `bookings` | `{ userId: 1, idempotencyKey: 1 }` where string | unique partial | Hold idempotency |
| `bookings` | `{ status: 1, holdExpiresAt: 1 }` where pending | partial | Expiry sweeper |
| `bookings` | `{ userId: 1, createdAt: -1 }` | normal | Booking history |
| `bookings` | `{ tripId: 1, status: 1 }` | normal | Occupancy |
| `payments` | `{ tranId: 1 }` | unique | SSLCommerz internal transaction ID |
| `payments` | `{ valId: 1 }` where string | unique partial | SSLCommerz validation ID replay safety |
| `payments` | `{ bookingId: 1 }` where `status = succeeded` | unique partial | One success per booking |
| `payments` | `{ bookingId: 1, idempotencyKey: 1 }` | unique | Payment idempotency |
| `email_deliveries` | `{ status: 1, createdAt: 1 }` | normal | Worker queue |
| `audit_events` | `{ entityType: 1, entityId: 1, createdAt: -1 }` | normal | Entity history |

---

## 11. Unresolved decisions

| ID | Decision | Impact | Lean |
|----|----------|--------|------|
| DB-01 | Approve segment-based inventory, superseding BR A-03/A-07 and U-03 | Core schema and availability rules | Segment-based (this design) |
| DB-02 | Is the fare still one price per trip for every segment? | Revenue and fairness; schema has `fareMinor` per trip | Yes, unchanged |
| DB-03 | Payment success after hold expiry (U-07) | Charged passenger without a seat; no refunds | Record the payment, do not auto-confirm, flag for manual review |
| DB-04 | Deactivating a trip with confirmed bookings (C-03) | No remediation path | Forbid deactivation when confirmed bookings exist |
| DB-05 | Retention/TTL for audit and email (D12) | Storage and compliance | No TTL; manual retention policy |
| DB-06 | Do operators see all trips or assigned trips (U-10)? | No `operatorId` on trips today | All trips (single operator) |
| DB-07 | PNR format and length (U-12) | Validator pattern and UX | 8 uppercase alphanumerics |
| DB-08 | Is `trips.trainId` denormalization acceptable (DM-03)? | Redundancy vs. query speed | Yes, validated at creation |
| DB-09 | Payment provider field shape (D3) | Webhook mapping | Generic `provider` + `providerReference` |
| DB-10 | Allowed `passengers.gender` values | Validation strictness | Confirm before enforcing an enum |
| DB-11 | Seat allocation history (DM-14) | Audit vs. simplicity | Current state only; bookings hold history |
| DB-12 | Trip status stored vs. derived (DM-05) | Cron vs. computed reads | Stored, advanced by a job |
| DB-13 | Audit immutability enforcement | Insider tampering | Insert/read-only role; no updates/deletes |
| DB-14 | Managed MongoDB with replica-set transactions | Deployment | Atlas (or equivalent) |
| DB-15 | Segment-based fare or distance pricing | Future pricing | Out of MVP |

---

## 12. Traceability

| Business rules | Schema elements |
|----------------|-----------------|
| BR-S-01 to BR-S-20 (schedules) | `trains`, `routes.stops`, `trips.stops` |
| BR-A-01 to BR-A-12 (segments, availability) | `bookings.boardingStopIndex/alightingStopIndex`, `seats.segments` |
| BR-H-01 to BR-H-13 (holds) | `bookings.status = pending_payment`, `holdExpiresAt`, `seats.segments.status = held` |
| BR-B-01 to BR-B-18 (booking) | `bookings`, embedded `passengers`, `seatNumbers` |
| BR-P-01 to BR-P-14 (payments) | `payments`, unique success index |
| BR-E-01 to BR-E-09 (email) | `verifications`, `email_deliveries` |
| BR-R-01 to BR-R-24 (permissions) | `users.role`, `bookings.userId` |
| NFR-1 to NFR-3 (correctness) | Seat unique index, conditional updates, transactions |
