# REST API Specification — Railway Ticket Booking Platform

- **Status:** Approved for implementation
- **Version:** 1.0
- **Base URLs:**
  - Core API: `https://api.railway-express.com/api/v1` (Local: `http://localhost:5000/api/v1`)
  - Authentication: `https://api.railway-express.com/api/auth` (Local: `http://localhost:5000/api/auth`)
- **Architecture:** Split architecture (Express.js backend API in `server/`, Next.js client in `client/`)
- **Auth Provider:** Better Auth (`better-auth`) with MongoDB adapter and secure session cookies
- **Payment Provider:** SSLCommerz (hosted checkout, IPN webhooks, server validation API, currency `BDT`)

---

## 1. Global API Conventions

### 1.1 Transport and Encoding
- All requests must use **HTTPS** in production.
- Request and response bodies are JSON encoded (`Content-Type: application/json; charset=utf-8`), except for SSLCommerz callbacks which arrive as `application/x-www-form-urlencoded`.
- Date and time fields use **ISO 8601 UTC strings** (e.g., `2026-12-01T07:00:00.000Z`).
- Date-only strings use `YYYY-MM-DD`.
- Monetary values are represented in **minor integer units (Poisha)** as integers (`fareMinor`, `totalMinor`, `amountMinor`) to eliminate floating-point rounding errors (e.g., `50000` = 500.00 BDT).
- Currency is strictly `BDT` (Bangladeshi Taka).

### 1.2 Authentication & Session Management
- Authentication is managed by **Better Auth**.
- Session tokens are transmitted automatically via HTTP-only, secure, same-site cookies (`better-auth.session_token`).
- All cross-origin requests from the Next.js frontend to the Express backend must specify `credentials: "include"`.
- Backend endpoints inspect session cookies via `auth.api.getSession({ headers: req.headers })`.
- Requests lacking a valid session token return `401 Unauthorized`.
- Actions requiring a verified email check `user.emailVerified === true`; unverified accounts return `403 Forbidden` with error code `EMAIL_NOT_VERIFIED`.

### 1.3 Authorization Roles
Every user has exactly one assigned role:
1. `passenger`: Standard traveller. Can search, hold seats, book, pay, and view own bookings.
2. `operator`: Railway operations personnel. Can manage trains, routes, trips, fares, and view segment occupancy and booking manifests.
3. `admin`: System administrator. Full operator privileges, plus station management, user role management, system-wide search, and payment remediation.

Role authorization is checked on the backend before executing any business logic.

### 1.4 Request Headers
| Header | Type | Description |
|--------|------|-------------|
| `Content-Type` | string | `application/json` for requests with JSON body. |
| `Idempotency-Key` | string | UUID or unique string (max 100 chars) required on state-mutating requests (`POST /api/v1/bookings`, `POST /api/v1/bookings/:id/payments`). |
| `X-Request-Id` | string | Optional client-generated tracing ID. Server generates one if missing. |

### 1.5 Standard Response Formats

#### Success Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "hasMore": true
  }
}
```
*(The `meta` object is included on paginated list endpoints.)*

#### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "STRING_ERROR_CODE",
    "message": "Human-readable explanation of what went wrong.",
    "details": [
      {
        "field": "contactEmail",
        "message": "Must be a valid email address."
      }
    ],
    "requestId": "req_01HP8T5B6X7Z"
  }
}
```

### 1.6 Standard Error Codes & HTTP Status Mapping

| HTTP Status | Error Code | Description |
|-------------|------------|-------------|
| `400` | `VALIDATION_ERROR` | Request payload, parameters, or query failed schema validation. |
| `400` | `BAD_REQUEST` | Business rule violated (e.g. origin equals destination). |
| `401` | `UNAUTHORIZED` | Authentication session missing, invalid, or expired. |
| `403` | `FORBIDDEN` | Authenticated user lacks permission for the requested resource. |
| `403` | `EMAIL_NOT_VERIFIED` | Email verification required before completing this action. |
| `404` | `NOT_FOUND` | Resource (trip, booking, train, user) does not exist or caller cannot access. |
| `409` | `SEAT_CONFLICT` | One or more requested seats are held or booked by another transaction. |
| `409` | `HOLD_EXPIRED` | The temporary seat reservation has passed its expiry deadline. |
| `409` | `ALREADY_EXISTS` | Unique constraint violation (e.g., station code, train number). |
| `422` | `UNPROCESSABLE_ENTITY` | Semantic failure (e.g., payment amount mismatch). |
| `429` | `RATE_LIMITED` | Too many requests; client must wait before retrying. |
| `500` | `INTERNAL_ERROR` | Unexpected server failure; trace logged with `requestId`. |
| `502` | `GATEWAY_ERROR` | Upstream failure calling SSLCommerz or transactional email API. |

---

## 2. Authentication Endpoints (`/api/auth/*`)

Managed directly via the **Better Auth** Express router mount.

### 2.1 Register New User
- **Method:** `POST`
- **URL:** `/api/auth/sign-up/email`
- **Access:** Public (Guest)
- **Description:** Registers a new passenger account, creates an unverified user and credentials, and enqueues an email verification link.

#### Request Body
```json
{
  "name": "Tanvir Hasan",
  "email": "tanvir@example.com",
  "password": "SecurePassword123!"
}
```
#### Validation Rules
- `name`: string, trimmed, min 1, max 120 chars.
- `email`: string, valid email format, max 254 chars, converted to lowercase.
- `password`: string, min 8 chars, max 128 chars, requires at least 1 uppercase, 1 lowercase, 1 number, and 1 symbol.

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6749ab12cd34ef5601234567",
      "name": "Tanvir Hasan",
      "email": "tanvir@example.com",
      "emailVerified": false,
      "role": "passenger",
      "createdAt": "2026-11-29T20:00:00.000Z"
    }
  }
}
```
*Sets `better-auth.session_token` HTTP-only cookie.*

#### Errors
- `400 VALIDATION_ERROR`: Missing or malformed parameters.
- `409 ALREADY_EXISTS`: `"An account with this email address already exists."`

---

### 2.2 Sign In
- **Method:** `POST`
- **URL:** `/api/auth/sign-in/email`
- **Access:** Public (Guest)
- **Description:** Authenticates with email and password, establishing a session.

#### Request Body
```json
{
  "email": "tanvir@example.com",
  "password": "SecurePassword123!"
}
```
#### Validation Rules
- `email`: required string, valid email format.
- `password`: required string.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6749ab12cd34ef5601234567",
      "name": "Tanvir Hasan",
      "email": "tanvir@example.com",
      "emailVerified": true,
      "role": "passenger"
    },
    "session": {
      "id": "6749ab99cd34ef5601239999",
      "expiresAt": "2026-12-29T20:00:00.000Z"
    }
  }
}
```
*Sets `better-auth.session_token` cookie.*

#### Errors
- `401 UNAUTHORIZED`: `"Invalid email or password."`
- `403 FORBIDDEN`: `"User account has been deactivated."`

---

### 2.3 Sign Out
- **Method:** `POST`
- **URL:** `/api/auth/sign-out`
- **Access:** Authenticated (Any role)
- **Description:** Revokes current session and clears session cookie.

#### Request Body
None.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Signed out successfully."
  }
}
```
*Clears `better-auth.session_token` cookie.*

---

### 2.4 Get Current Session & User
- **Method:** `GET`
- **URL:** `/api/auth/get-session`
- **Access:** Public / Authenticated
- **Description:** Returns the active session and user object if authenticated, or null.

#### Request Headers
- Cookie containing `better-auth.session_token`.

#### Success Response (`200 OK` - Authenticated)
```json
{
  "success": true,
  "data": {
    "session": {
      "id": "6749ab99cd34ef5601239999",
      "userId": "6749ab12cd34ef5601234567",
      "expiresAt": "2026-12-29T20:00:00.000Z"
    },
    "user": {
      "id": "6749ab12cd34ef5601234567",
      "name": "Tanvir Hasan",
      "email": "tanvir@example.com",
      "emailVerified": true,
      "role": "passenger"
    }
  }
}
```

#### Success Response (`200 OK` - Unauthenticated)
```json
{
  "success": true,
  "data": null
}
```

---

### 2.5 Verify Email Token
- **Method:** `GET` or `POST`
- **URL:** `/api/auth/verify-email`
- **Access:** Public
- **Description:** Validates verification token and marks user's `emailVerified` true.

#### Query Parameters / Body
- `token`: string, required verification token.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "status": true,
    "message": "Email successfully verified."
  }
}
```

#### Errors
- `400 VALIDATION_ERROR`: `"Token is invalid or expired."`

---

### 2.6 Request Password Reset
- **Method:** `POST`
- **URL:** `/api/auth/forget-password`
- **Access:** Public
- **Description:** Sends a time-limited password reset link to user's registered email.

#### Request Body
```json
{
  "email": "tanvir@example.com"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "If an account exists for this email, a reset link has been sent."
  }
}
```

---

### 2.7 Reset Password with Token
- **Method:** `POST`
- **URL:** `/api/auth/reset-password`
- **Access:** Public
- **Description:** Updates password using a verified reset token and revokes existing sessions.

#### Request Body
```json
{
  "token": "a8f3b...valid_token",
  "newPassword": "NewSecurePassword456!"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Password reset successfully. Please log in with your new password."
  }
}
```

---

## 3. Search & Discovery Endpoints (`/api/v1`)

### 3.1 List Active Stations
- **Method:** `GET`
- **URL:** `/api/v1/stations`
- **Access:** Public (Guest)
- **Description:** Retrieves all active railway stations for search origin/destination dropdowns.

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `search` | string | No | Case-insensitive prefix search on station code, name, or city. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "674900000000000000000001",
      "code": "DA",
      "name": "Dhaka Kamalapur",
      "city": "Dhaka"
    },
    {
      "id": "674900000000000000000002",
      "code": "CML",
      "name": "Cumilla",
      "city": "Cumilla"
    },
    {
      "id": "674900000000000000000003",
      "code": "CTG",
      "name": "Chattogram",
      "city": "Chattogram"
    }
  ]
}
```

---

### 3.2 Search Trips for Travel Segment
- **Method:** `GET`
- **URL:** `/api/v1/trips`
- **Access:** Public (Guest)
- **Description:** Searches scheduled trips running between two stations on a specific date. Excludes trips that have already departed, trips where origin does not precede destination, or trips with zero available seats for that segment.

#### Query Parameters
| Parameter | Type | Required | Validation / Description |
|-----------|------|----------|--------------------------|
| `from` | string | Yes | Origin station code (e.g., `DA`) or station ObjectId. |
| `to` | string | Yes | Destination station code (e.g., `CTG`) or station ObjectId. Must differ from `from`. |
| `date` | string | Yes | Travel service date format `YYYY-MM-DD`. Cannot be in the past. |
| `sort` | string | No | Sort order: `departure` (default) or `fare`. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "674911111111111111111101",
      "train": {
        "id": "674922222222222222222201",
        "number": "701",
        "name": "Subarna Express"
      },
      "serviceDate": "2026-12-05",
      "boarding": {
        "stationId": "674900000000000000000001",
        "code": "DA",
        "name": "Dhaka Kamalapur",
        "scheduledAt": "2026-12-05T07:00:00.000Z",
        "stopIndex": 0
      },
      "alighting": {
        "stationId": "674900000000000000000003",
        "code": "CTG",
        "name": "Chattogram",
        "scheduledAt": "2026-12-05T12:30:00.000Z",
        "stopIndex": 2
      },
      "durationMinutes": 330,
      "fareMinor": 45000,
      "currency": "BDT",
      "availableSeats": 84,
      "totalSeats": 100,
      "status": "scheduled"
    }
  ]
}
```

#### Errors
- `400 VALIDATION_ERROR`:
  - `from` equals `to`: `"Origin and destination stations cannot be identical."`
  - `date` in the past: `"Search date cannot be in the past."`
  - Missing parameters.

---

### 3.3 Get Trip Details by ID
- **Method:** `GET`
- **URL:** `/api/v1/trips/:id`
- **Access:** Public (Guest)
- **Description:** Retrieves complete trip timetable, route stops snapshot, scheduled times, and pricing.

#### Path Parameters
- `id`: string, valid 24-hex-char MongoDB ObjectId.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "674911111111111111111101",
    "train": {
      "id": "674922222222222222222201",
      "number": "701",
      "name": "Subarna Express",
      "seatCapacity": 100
    },
    "routeId": "674933333333333333333301",
    "serviceDate": "2026-12-05",
    "departureAt": "2026-12-05T07:00:00.000Z",
    "arrivalAt": "2026-12-05T12:30:00.000Z",
    "fareMinor": 45000,
    "currency": "BDT",
    "status": "scheduled",
    "stops": [
      {
        "index": 0,
        "stationId": "674900000000000000000001",
        "code": "DA",
        "name": "Dhaka Kamalapur",
        "offsetMinutes": 0,
        "scheduledAt": "2026-12-05T07:00:00.000Z"
      },
      {
        "index": 1,
        "stationId": "674900000000000000000002",
        "code": "CML",
        "name": "Cumilla",
        "offsetMinutes": 150,
        "scheduledAt": "2026-12-05T09:30:00.000Z"
      },
      {
        "index": 2,
        "stationId": "674900000000000000000003",
        "code": "CTG",
        "name": "Chattogram",
        "offsetMinutes": 330,
        "scheduledAt": "2026-12-05T12:30:00.000Z"
      }
    ]
  }
}
```

#### Errors
- `400 VALIDATION_ERROR`: Invalid MongoDB ObjectId format.
- `404 NOT_FOUND`: `"Trip not found."`

---

## 4. Seats & Real-Time Availability (`/api/v1/trips/:id/seats`)

### 4.1 Get Seat Availability Map for Segment
- **Method:** `GET`
- **URL:** `/api/v1/trips/:id/seats`
- **Access:** Public (Guest)
- **Description:** Returns the state of all 100 seats for the designated travel segment (`boardingStationId` $\rightarrow$ `alightingStationId`). Seats held under an unexpired hold or booked on overlapping segments return `held` or `booked`.

#### Path Parameters
- `id`: string, trip ObjectId.

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `fromStationId` | string | Yes | Origin stop station ObjectId. |
| `toStationId` | string | Yes | Destination stop station ObjectId. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "tripId": "674911111111111111111101",
    "boardingStopIndex": 0,
    "alightingStopIndex": 2,
    "fareMinor": 45000,
    "currency": "BDT",
    "totalSeats": 100,
    "availableCount": 98,
    "heldCount": 1,
    "bookedCount": 1,
    "seats": [
      {
        "seatNumber": 1,
        "status": "booked"
      },
      {
        "seatNumber": 2,
        "status": "held"
      },
      {
        "seatNumber": 3,
        "status": "available"
      },
      {
        "seatNumber": 100,
        "status": "available"
      }
    ]
  }
}
```

#### Errors
- `400 BAD_REQUEST`: Origin station does not precede destination station on this route.
- `404 NOT_FOUND`: Trip or station not found.

---

## 5. Bookings & Holds (`/api/v1/bookings`)

### 5.1 Create Seat Hold (Hold Reservation)
- **Method:** `POST`
- **URL:** `/api/v1/bookings`
- **Access:** Authenticated (`passenger`, verified email required)
- **Description:** Atomically locks requested seat segments for a 10-minute hold window. Creates a booking in `pending_payment` status. Requires `Idempotency-Key` header.

#### Request Headers
| Header | Required | Description |
|--------|----------|-------------|
| `Idempotency-Key` | Yes | Unique string (UUID) to guard against duplicate submissions. |

#### Request Body
```json
{
  "tripId": "674911111111111111111101",
  "boardingStationId": "674900000000000000000001",
  "alightingStationId": "674900000000000000000003",
  "seatNumbers": [12, 13],
  "contactEmail": "tanvir@example.com",
  "contactPhone": "+8801711000000"
}
```

#### Validation Rules
- `tripId`: required valid ObjectId.
- `boardingStationId`, `alightingStationId`: required valid ObjectIds; boarding stop must precede alighting stop.
- `seatNumbers`: array of integers, min 1, max 100, unique items, each item between 1 and 100.
- `contactEmail`: valid email, max 254 chars.
- `contactPhone`: string, 6 to 20 characters, international format.

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "bookingId": "6749bbbbbbbbbbbbbbbbbb01",
    "tripId": "674911111111111111111101",
    "status": "pending_payment",
    "seatNumbers": [12, 13],
    "fareMinorPerSeat": 45000,
    "totalMinor": 90000,
    "currency": "BDT",
    "holdExpiresAt": "2026-11-29T20:55:00.000Z",
    "holdDurationSeconds": 600,
    "contactEmail": "tanvir@example.com",
    "contactPhone": "+8801711000000",
    "createdAt": "2026-11-29T20:45:00.000Z"
  }
}
```

#### Errors
- `401 UNAUTHORIZED`: No active session.
- `403 EMAIL_NOT_VERIFIED`: Email verification is required prior to booking.
- `409 SEAT_CONFLICT`:
  ```json
  {
    "success": false,
    "error": {
      "code": "SEAT_CONFLICT",
      "message": "One or more selected seats are no longer available.",
      "details": {
        "unavailableSeats": [12]
      },
      "requestId": "req_12345"
    }
  }
  ```
- `400 BAD_REQUEST`: Trip departed or invalid stop sequence.

---

### 5.2 Attach Passenger Details to Hold
- **Method:** `PATCH`
- **URL:** `/api/v1/bookings/:id/passengers`
- **Access:** Authenticated (Booking owner only)
- **Description:** Adds traveller details for each held seat before payment. Must equal the exact number of held seats.

#### Path Parameters
- `id`: string, booking ObjectId.

#### Request Body
```json
{
  "passengers": [
    {
      "name": "Tanvir Hasan",
      "age": 30,
      "gender": "male",
      "seatNumber": 12
    },
    {
      "name": "Nusrat Jahan",
      "age": 28,
      "gender": "female",
      "seatNumber": 13
    }
  ]
}
```

#### Validation Rules
- `passengers`: array of objects, length must strictly equal `booking.seatNumbers.length`.
- `passengers[].name`: string, 1 to 120 chars.
- `passengers[].age`: integer, 0 to 120.
- `passengers[].gender`: string enum (`"male"`, `"female"`, `"other"`).
- `passengers[].seatNumber`: integer matching one of the held `seatNumbers`. Each seat must be assigned exactly once.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "bookingId": "6749bbbbbbbbbbbbbbbbbb01",
    "status": "pending_payment",
    "passengers": [
      {
        "passengerId": "6749cccccccccccccccccc01",
        "name": "Tanvir Hasan",
        "age": 30,
        "gender": "male",
        "seatNumber": 12
      },
      {
        "passengerId": "6749cccccccccccccccccc02",
        "name": "Nusrat Jahan",
        "age": 28,
        "gender": "female",
        "seatNumber": 13
      }
    ],
    "totalMinor": 90000,
    "currency": "BDT",
    "holdExpiresAt": "2026-11-29T20:55:00.000Z"
  }
}
```

#### Errors
- `403 FORBIDDEN`: Caller does not own this booking.
- `409 HOLD_EXPIRED`: Hold expired before traveller details were saved.
- `400 VALIDATION_ERROR`: Mismatched passenger count or duplicate seat assignments.

---

### 5.3 List Passenger's Bookings
- **Method:** `GET`
- **URL:** `/api/v1/bookings`
- **Access:** Authenticated (`passenger`)
- **Description:** Returns paginated list of bookings created by the current user.

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `status` | string | No | Filter by `confirmed`, `pending_payment`, `failed`, `expired`. |
| `page` | integer | No | Default `1`. |
| `limit` | integer | No | Default `10`, max `50`. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "6749bbbbbbbbbbbbbbbbbb01",
      "pnr": "BR89AC22",
      "status": "confirmed",
      "tripSnapshot": {
        "trainNumber": "701",
        "trainName": "Subarna Express",
        "serviceDate": "2026-12-05",
        "departureAt": "2026-12-05T07:00:00.000Z",
        "arrivalAt": "2026-12-05T12:30:00.000Z",
        "boarding": { "code": "DA", "name": "Dhaka Kamalapur" },
        "alighting": { "code": "CTG", "name": "Chattogram" }
      },
      "seatNumbers": [12, 13],
      "totalMinor": 90000,
      "currency": "BDT",
      "confirmedAt": "2026-11-29T20:50:12.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "hasMore": false
  }
}
```

---

### 5.4 Get Booking by ID
- **Method:** `GET`
- **URL:** `/api/v1/bookings/:id`
- **Access:** Authenticated (Owner, Operator of the trip, or Admin)
- **Description:** Returns complete booking details including passenger records and payment state.

#### Path Parameters
- `id`: string, booking ObjectId.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "6749bbbbbbbbbbbbbbbbbb01",
    "pnr": "BR89AC22",
    "userId": "6749ab12cd34ef5601234567",
    "tripId": "674911111111111111111101",
    "status": "confirmed",
    "tripSnapshot": {
      "trainNumber": "701",
      "trainName": "Subarna Express",
      "serviceDate": "2026-12-05",
      "departureAt": "2026-12-05T07:00:00.000Z",
      "arrivalAt": "2026-12-05T12:30:00.000Z",
      "boarding": { "code": "DA", "name": "Dhaka Kamalapur", "scheduledAt": "2026-12-05T07:00:00.000Z" },
      "alighting": { "code": "CTG", "name": "Chattogram", "scheduledAt": "2026-12-05T12:30:00.000Z" }
    },
    "seatNumbers": [12, 13],
    "passengers": [
      {
        "passengerId": "6749cccccccccccccccccc01",
        "name": "Tanvir Hasan",
        "age": 30,
        "gender": "male",
        "seatNumber": 12
      },
      {
        "passengerId": "6749cccccccccccccccccc02",
        "name": "Nusrat Jahan",
        "age": 28,
        "gender": "female",
        "seatNumber": 13
      }
    ],
    "contactEmail": "tanvir@example.com",
    "contactPhone": "+8801711000000",
    "fareMinorPerSeat": 45000,
    "totalMinor": 90000,
    "currency": "BDT",
    "confirmedAt": "2026-11-29T20:50:12.000Z",
    "payment": {
      "status": "succeeded",
      "tranId": "TXN_6749BB01_9901",
      "cardType": "BKASH-BKash",
      "bankTranId": "26112920501234"
    }
  }
}
```

#### Errors
- `403 FORBIDDEN`: Non-owner passenger attempting to view another's booking.
- `404 NOT_FOUND`: Booking does not exist.

---

### 5.5 Lookup Ticket by PNR
- **Method:** `GET`
- **URL:** `/api/v1/bookings/pnr/:pnr`
- **Access:** Authenticated (Owner or Admin)
- **Description:** Fetches confirmed ticket details by the 8-character PNR code.

#### Path Parameters
- `pnr`: string, 8 alphanumeric uppercase characters (e.g., `BR89AC22`).

#### Success Response (`200 OK`)
Identical payload to Section 5.4.

#### Errors
- `400 VALIDATION_ERROR`: Invalid PNR format.
- `403 FORBIDDEN`: Unauthorized access.
- `404 NOT_FOUND`: No booking matches this PNR.

---

### 5.6 Release Seat Hold Explicitly
- **Method:** `DELETE`
- **URL:** `/api/v1/bookings/:id/hold`
- **Access:** Authenticated (Booking owner only)
- **Description:** Allows user to cancel pending checkout early, releasing seat segments immediately rather than waiting for TTL expiry.

#### Path Parameters
- `id`: string, booking ObjectId.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Seat hold released successfully.",
    "status": "expired"
  }
}
```

#### Errors
- `400 BAD_REQUEST`: Cannot release a confirmed booking.
- `403 FORBIDDEN`: Unauthorized caller.

---

## 6. Payments & SSLCommerz Integration (`/api/v1/payments`)

### 6.1 Initiate SSLCommerz Hosted Checkout
- **Method:** `POST`
- **URL:** `/api/v1/bookings/:id/payments`
- **Access:** Authenticated (Booking owner only)
- **Description:** Initiates an SSLCommerz payment session for an active hold. Calls SSLCommerz Session API and returns the gateway redirect URL. Requires `Idempotency-Key` header.

#### Request Headers
| Header | Required | Description |
|--------|----------|-------------|
| `Idempotency-Key` | Yes | Unique idempotency token per payment attempt. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "paymentId": "6749dddddddddddddddddd01",
    "tranId": "TXN_6749BB01_9901",
    "redirectUrl": "https://sandbox.sslcommerz.com/EasyCheckOut/testcde842910fa324901",
    "totalMinor": 90000,
    "currency": "BDT",
    "expiresAt": "2026-11-29T20:55:00.000Z"
  }
}
```

#### Errors
- `400 BAD_REQUEST`: Missing passenger details on the booking.
- `403 FORBIDDEN`: Caller does not own booking.
- `409 HOLD_EXPIRED`: Hold has expired; new hold required.
- `409 ALREADY_EXISTS`: Booking is already confirmed or paid.
- `502 GATEWAY_ERROR`: SSLCommerz session initialization failed.

---

### 6.2 SSLCommerz Success Return Route
- **Method:** `POST`
- **URL:** `/api/v1/payments/sslcommerz/success`
- **Access:** Public (Invoked by passenger browser redirected via POST by SSLCommerz)
- **Content-Type:** `application/x-www-form-urlencoded`
- **Description:** Handles SSLCommerz browser redirect upon user completing payment. Validates transaction via SSLCommerz Validation API, confirms booking atomically in MongoDB, and redirects browser (HTTP 302) to the Next.js frontend confirmation view.

#### Expected POST Fields from SSLCommerz
- `tran_id`: string (Internal transaction ID)
- `val_id`: string (SSLCommerz validation ID)
- `amount`: string (e.g., `"900.00"`)
- `card_type`: string (e.g., `"BKASH-BKash"`)
- `status`: string (`"VALID"`)
- `bank_tran_id`: string

#### Response (`302 Found` Redirect)
- If validation succeeds: Redirects to `https://railway-express.com/bookings/confirmation?pnr=BR89AC22`
- If validation fails or hold expired: Redirects to `https://railway-express.com/checkout/:bookingId?error=payment_failed`

---

### 6.3 SSLCommerz Fail Return Route
- **Method:** `POST`
- **URL:** `/api/v1/payments/sslcommerz/fail`
- **Access:** Public (SSLCommerz browser redirect)
- **Content-Type:** `application/x-www-form-urlencoded`
- **Description:** Records payment failure, updates booking status to `failed`, releases seat segments, and redirects browser to frontend checkout failure screen.

#### Response (`302 Found` Redirect)
Redirects to `https://railway-express.com/checkout/:bookingId?error=payment_declined`.

---

### 6.4 SSLCommerz Cancel Return Route
- **Method:** `POST`
- **URL:** `/api/v1/payments/sslcommerz/cancel`
- **Access:** Public (SSLCommerz browser redirect)
- **Content-Type:** `application/x-www-form-urlencoded`
- **Description:** Records payment cancellation and redirects browser to checkout with cancellation notice.

#### Response (`302 Found` Redirect)
Redirects to `https://railway-express.com/checkout/:bookingId?error=payment_cancelled`.

---

### 6.5 SSLCommerz IPN (Instant Payment Notification) Webhook
- **Method:** `POST`
- **URL:** `/api/v1/payments/sslcommerz/ipn`
- **Access:** Public (SSLCommerz Server Webhook)
- **Content-Type:** `application/x-www-form-urlencoded`
- **Description:** Server-to-server asynchronous notification. Backend validates `val_id` with SSLCommerz Validation API. If valid and not already confirmed by the success return route, an ACID transaction executes confirming payment, booking, seats, email outbox, and audit event.

#### Expected POST Fields
- `tran_id`, `val_id`, `amount`, `currency`, `status`, `bank_tran_id`, `verify_sign`.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "IPN processed and verified successfully."
}
```

#### Errors
- `400 BAD_REQUEST`: Validation API failed or returned `status !== "VALID"`.
- `422 UNPROCESSABLE_ENTITY`: Amount or currency mismatch.
- `500 INTERNAL_ERROR`: Database transaction retry exhausted; returns 500 so SSLCommerz will retry IPN.

---

## 7. Refunds & Payment Remediation (`/api/v1/admin/refunds`)

> **Business Policy:** Confirmed passenger bookings are strictly **final and non-refundable** by passengers. There is no customer-facing cancellation or refund endpoint.
> The refund endpoints below are restricted strictly to **Administrators** for operational remediation (e.g., resolving duplicate gateway charges, late payments where seats were lost, or railway service cancellations).

### 7.1 Initiate Admin Refund via SSLCommerz
- **Method:** `POST`
- **URL:** `/api/v1/admin/payments/:id/refund`
- **Access:** Authenticated (`admin` only)
- **Description:** Dispatches an official refund request to SSLCommerz Refund API (`/validator/api/refundAPI.php`) for a specific successful payment.

#### Path Parameters
- `id`: string, payment ObjectId.

#### Request Body
```json
{
  "refundAmountMinor": 90000,
  "refundRemarks": "Duplicate payment received due to network timeout."
}
```

#### Validation Rules
- `refundAmountMinor`: integer > 0, cannot exceed `payment.amountMinor`.
- `refundRemarks`: string, 10 to 500 chars explaining remediation reason.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "refundId": "REF_6749EE01_001",
    "paymentId": "6749dddddddddddddddddd01",
    "bookingId": "6749bbbbbbbbbbbbbbbbbb01",
    "refundAmountMinor": 90000,
    "currency": "BDT",
    "status": "refund_initiated",
    "sslcommerzRefundRef": "REF20261129999",
    "createdAt": "2026-11-29T21:00:00.000Z"
  }
}
```

#### Errors
- `403 FORBIDDEN`: Caller is not an Administrator.
- `404 NOT_FOUND`: Payment record not found.
- `400 BAD_REQUEST`: Payment status is not `succeeded`, or payment already refunded.
- `502 GATEWAY_ERROR`: SSLCommerz refund API rejection.

---

### 7.2 List Payment Remediation & Refunds
- **Method:** `GET`
- **URL:** `/api/v1/admin/refunds`
- **Access:** Authenticated (`admin` only)
- **Description:** Lists all gateway refunds and flagged late-payment reconciliation cases.

#### Query Parameters
- `page`: int (default 1)
- `limit`: int (default 20)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "refundId": "REF_6749EE01_001",
      "paymentId": "6749dddddddddddddddddd01",
      "tranId": "TXN_6749BB01_9901",
      "refundAmountMinor": 90000,
      "currency": "BDT",
      "status": "refunded",
      "remarks": "Duplicate payment received due to network timeout.",
      "createdAt": "2026-11-29T21:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "hasMore": false
  }
}
```

---

## 8. Railway Management — Operator Endpoints (`/api/v1/operator/*`)

### 8.1 Create Train
- **Method:** `POST`
- **URL:** `/api/v1/operator/trains`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Registers a physical train asset. MVP fixed capacity is exactly 100 seats.

#### Request Body
```json
{
  "number": "701",
  "name": "Subarna Express"
}
```

#### Validation Rules
- `number`: required string, 1 to 20 uppercase alphanumerics, unique across system.
- `name`: required string, 1 to 120 chars.

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "674922222222222222222201",
    "number": "701",
    "name": "Subarna Express",
    "seatCapacity": 100,
    "status": "active",
    "createdAt": "2026-11-29T20:00:00.000Z"
  }
}
```

#### Errors
- `409 ALREADY_EXISTS`: `"Train with number '701' already exists."`

---

### 8.2 List Trains
- **Method:** `GET`
- **URL:** `/api/v1/operator/trains`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Lists all registered trains.

#### Query Parameters
- `status`: optional string (`active` or `inactive`).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "674922222222222222222201",
      "number": "701",
      "name": "Subarna Express",
      "seatCapacity": 100,
      "status": "active"
    }
  ]
}
```

---

### 8.3 Create Route Version
- **Method:** `POST`
- **URL:** `/api/v1/operator/routes`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Creates an immutable route version with strictly ordered stops and offset minutes. Supersedes any existing active route for the train.

#### Request Body
```json
{
  "trainId": "674922222222222222222201",
  "stops": [
    {
      "stationId": "674900000000000000000001",
      "offsetMinutes": 0
    },
    {
      "stationId": "674900000000000000000002",
      "offsetMinutes": 150
    },
    {
      "stationId": "674900000000000000000003",
      "offsetMinutes": 330
    }
  ]
}
```

#### Validation Rules
- `trainId`: valid ObjectId of an active train.
- `stops`: array of minimum 2 items.
- `stops[].stationId`: valid active station ObjectId. No duplicate stations permitted.
- `stops[].offsetMinutes`: strictly increasing integers. First stop must be `0`.

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "674933333333333333333301",
    "trainId": "674922222222222222222201",
    "version": 1,
    "status": "active",
    "stops": [
      { "index": 0, "stationId": "674900000000000000000001", "code": "DA", "name": "Dhaka Kamalapur", "offsetMinutes": 0 },
      { "index": 1, "stationId": "674900000000000000000002", "code": "CML", "name": "Cumilla", "offsetMinutes": 150 },
      { "index": 2, "stationId": "674900000000000000000003", "code": "CTG", "name": "Chattogram", "offsetMinutes": 330 }
    ],
    "createdAt": "2026-11-29T20:00:00.000Z"
  }
}
```

#### Errors
- `400 VALIDATION_ERROR`: Duplicate stations or non-increasing offsets.

---

### 8.4 Create Scheduled Trip
- **Method:** `POST`
- **URL:** `/api/v1/operator/trips`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Schedules a trip on a specific date. Atomically materializes exactly 100 seat documents for segment-based availability.

#### Request Body
```json
{
  "trainId": "674922222222222222222201",
  "routeId": "674933333333333333333301",
  "serviceDate": "2026-12-05",
  "departureAt": "2026-12-05T07:00:00.000Z",
  "fareMinor": 45000
}
```

#### Validation Rules
- `trainId`: valid active train ObjectId.
- `routeId`: valid route ObjectId matching train.
- `serviceDate`: `YYYY-MM-DD`.
- `departureAt`: ISO date, cannot be in the past. Final arrival is computed as `departureAt + lastStop.offsetMinutes`.
- `fareMinor`: integer $\ge 0$ (minor units in BDT).

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "674911111111111111111101",
    "trainId": "674922222222222222222201",
    "routeId": "674933333333333333333301",
    "serviceDate": "2026-12-05",
    "departureAt": "2026-12-05T07:00:00.000Z",
    "arrivalAt": "2026-12-05T12:30:00.000Z",
    "fareMinor": 45000,
    "currency": "BDT",
    "status": "scheduled",
    "seatCount": 100
  }
}
```

#### Errors
- `409 ALREADY_EXISTS`: Train already has a scheduled trip departing at that timestamp.
- `400 BAD_REQUEST`: Departure date/time is in the past.

---

### 8.5 View Segment Occupancy Breakdown
- **Method:** `GET`
- **URL:** `/api/v1/operator/trips/:id/occupancy`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Returns occupancy stats for each individual segment leg of the route.

#### Path Parameters
- `id`: trip ObjectId.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "tripId": "674911111111111111111101",
    "trainNumber": "701",
    "serviceDate": "2026-12-05",
    "segments": [
      {
        "segmentIndex": 0,
        "from": { "code": "DA", "name": "Dhaka Kamalapur" },
        "to": { "code": "CML", "name": "Cumilla" },
        "availableSeats": 84,
        "heldSeats": 2,
        "bookedSeats": 14,
        "occupancyPercentage": 16.0
      },
      {
        "segmentIndex": 1,
        "from": { "code": "CML", "name": "Cumilla" },
        "to": { "code": "CTG", "name": "Chattogram" },
        "availableSeats": 90,
        "heldSeats": 0,
        "bookedSeats": 10,
        "occupancyPercentage": 10.0
      }
    ]
  }
}
```

---

### 8.6 View Trip Bookings Manifest
- **Method:** `GET`
- **URL:** `/api/v1/operator/trips/:id/bookings`
- **Access:** Authenticated (`operator` or `admin`)
- **Description:** Returns passenger manifest and bookings confirmed on this trip.

#### Query Parameters
- `status`: optional filter (default `confirmed`).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "bookingId": "6749bbbbbbbbbbbbbbbbbb01",
      "pnr": "BR89AC22",
      "boarding": "DA",
      "alighting": "CTG",
      "contactPhone": "+8801711000000",
      "passengers": [
        { "name": "Tanvir Hasan", "age": 30, "gender": "male", "seatNumber": 12 },
        { "name": "Nusrat Jahan", "age": 28, "gender": "female", "seatNumber": 13 }
      ]
    }
  ]
}
```

---

## 9. Administration Endpoints (`/api/v1/admin/*`)

### 9.1 Create Station
- **Method:** `POST`
- **URL:** `/api/v1/admin/stations`
- **Access:** Authenticated (`admin` only)
- **Description:** Registers a new railway station.

#### Request Body
```json
{
  "code": "SYL",
  "name": "Sylhet",
  "city": "Sylhet"
}
```

#### Validation Rules
- `code`: required string, 2 to 10 uppercase alphanumerics (`^[A-Z0-9]{2,10}$`), unique.
- `name`: string, 1 to 120 chars.
- `city`: string, 1 to 120 chars.

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "674900000000000000000004",
    "code": "SYL",
    "name": "Sylhet",
    "city": "Sylhet",
    "active": true,
    "createdAt": "2026-11-29T20:00:00.000Z"
  }
}
```

---

### 9.2 Update or Deactivate Station
- **Method:** `PATCH`
- **URL:** `/api/v1/admin/stations/:id`
- **Access:** Authenticated (`admin` only)
- **Description:** Modifies station name, city, or sets `active: false`. Deactivation prevents new route inclusion while preserving historical bookings.

#### Request Body
```json
{
  "name": "Sylhet Railway Junction",
  "active": false
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "674900000000000000000004",
    "code": "SYL",
    "name": "Sylhet Railway Junction",
    "city": "Sylhet",
    "active": false,
    "updatedAt": "2026-11-29T20:30:00.000Z"
  }
}
```

---

### 9.3 List Users
- **Method:** `GET`
- **URL:** `/api/v1/admin/users`
- **Access:** Authenticated (`admin` only)
- **Description:** Lists user accounts with filtering by role or search.

#### Query Parameters
- `role`: optional filter (`passenger`, `operator`, `admin`).
- `search`: optional email or name query.
- `page`: int (default 1).
- `limit`: int (default 20).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "6749ab12cd34ef5601234567",
      "name": "Tanvir Hasan",
      "email": "tanvir@example.com",
      "role": "passenger",
      "emailVerified": true,
      "createdAt": "2026-11-29T20:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "hasMore": false
  }
}
```

---

### 9.4 Assign User Role
- **Method:** `PATCH`
- **URL:** `/api/v1/admin/users/:id/role`
- **Access:** Authenticated (`admin` only)
- **Description:** Updates a user's role. Changes take effect on the user's subsequent requests. Logs an audit event.

#### Request Body
```json
{
  "role": "operator"
}
```

#### Validation Rules
- `role`: required string enum (`passenger`, `operator`, `admin`).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "userId": "6749ab12cd34ef5601234567",
    "role": "operator",
    "updatedAt": "2026-11-29T20:45:00.000Z"
  }
}
```

---

### 9.5 Search Bookings (Global)
- **Method:** `GET`
- **URL:** `/api/v1/admin/bookings/search`
- **Access:** Authenticated (`admin` only)
- **Description:** Global booking search by PNR, passenger email, or phone.

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pnr` | string | No | Full PNR match. |
| `email` | string | No | Passenger or contact email prefix search. |
| `phone` | string | No | Contact phone number search. |

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "6749bbbbbbbbbbbbbbbbbb01",
      "pnr": "BR89AC22",
      "userId": "6749ab12cd34ef5601234567",
      "status": "confirmed",
      "contactEmail": "tanvir@example.com",
      "contactPhone": "+8801711000000",
      "totalMinor": 90000,
      "currency": "BDT",
      "confirmedAt": "2026-11-29T20:50:12.000Z"
    }
  ]
}
```

---

### 9.6 View Audit Trail
- **Method:** `GET`
- **URL:** `/api/v1/admin/audit-events`
- **Access:** Authenticated (`admin` only)
- **Description:** Queries the append-only audit event collection.

#### Query Parameters
- `action`: string filter (e.g., `booking.confirmed`, `role.changed`, `trip.created`).
- `entityType`: string filter (`booking`, `user`, `trip`, `route`, `payment`).
- `page`: integer (default 1).
- `limit`: integer (default 50).

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "6749ff000000000000000001",
      "actorUserId": "6749ab12cd34ef5601234567",
      "action": "booking.confirmed",
      "entityType": "booking",
      "entityId": "6749bbbbbbbbbbbbbbbbbb01",
      "metadata": {
        "pnr": "BR89AC22",
        "seats": [12, 13],
        "totalMinor": 90000
      },
      "createdAt": "2026-11-29T20:50:12.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 1,
    "hasMore": false
  }
}
```

---

### 9.7 Admin Dashboard Overview

- **Method:** `GET`
- **URL:** `/api/v1/admin/overview`
- **Access:** Authenticated (`admin` only)
- **Description:** Returns aggregated platform stats for the admin dashboard: account and inventory totals, payment revenue by status, booking distributions, and the most recent bookings. Each section is a small `$group` aggregation; the booking sections share a single `$facet`.

#### Query Parameters

None.

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "totals": {
      "users": 7,
      "trains": 25,
      "bookings": 5,
      "passengers": 5,
      "paidBookings": 0,
      "unpaidBookings": 5
    },
    "revenue": {
      "currency": "BDT",
      "collected": 1500,
      "pending": 2200,
      "failed": 1800,
      "refunded": 0
    },
    "usersByRole": [
      { "role": "passenger", "count": 5 },
      { "role": "operator", "count": 1 },
      { "role": "admin", "count": 1 }
    ],
    "trainsByStatus": [
      { "status": "active", "count": 23 },
      { "status": "inactive", "count": 2 }
    ],
    "bookingsByStatus": [
      { "status": "unpaid", "bookings": 5, "passengers": 5 }
    ],
    "bookingsByCoachClass": [
      { "coachClass": "SNIGDHA", "bookings": 2, "passengers": 2 },
      { "coachClass": "AC_B", "bookings": 1, "passengers": 1 }
    ],
    "topRoutes": [
      { "from": "DHK", "to": "CTG", "bookings": 5, "passengers": 5 }
    ],
    "paymentsByStatus": [
      { "status": "success", "attempts": 1, "amount": 1500 },
      { "status": "pending", "attempts": 1, "amount": 2200 },
      { "status": "failed", "attempts": 1, "amount": 1800 }
    ],
    "recentBookings": [
      {
        "id": "6749bbbbbbbbbbbbbbbbbb01",
        "userName": "Tanvir Hasan",
        "trainNumber": "711",
        "trainName": "Padma Express",
        "from": "DHK",
        "to": "CTG",
        "date": "2026-12-08",
        "coachClass": "SNIGDHA",
        "status": "unpaid",
        "passengerCount": 1,
        "createdAt": "2026-12-07T11:08:47.162Z"
      }
    ]
  }
}
```

#### Field Notes
- `revenue.collected` sums `payments.amount` for `success` payments; `pending` covers `pending` and `processing`; `failed` covers `failed` and `cancelled`. `payments.amount` is currently stored in whole BDT.
- `bookingsByStatus`, `bookingsByCoachClass`, and `topRoutes` count the stored booking status (`unpaid` or `paid`) and the number of passengers embedded in each booking.
- `topRoutes` is limited to the five busiest `from`/`to` pairs.
- `recentBookings` is limited to the five most recently created bookings.

#### Errors
- `401 UNAUTHORIZED`: No active session.
- `403 FORBIDDEN`: Caller is not an Administrator.
- `500 INTERNAL_ERROR`: Aggregation failed.

---

## 10. Health & Readiness Endpoints (`/api/health`)

### 10.1 Liveness Probe
- **Method:** `GET`
- **URL:** `/api/health`
- **Access:** Public
- **Description:** Basic service liveness and database ping check.

#### Success Response (`200 OK`)
```json
{
  "status": "healthy",
  "timestamp": "2026-11-29T20:55:00.000Z",
  "database": "connected"
}
```

### 10.2 Readiness Probe
- **Method:** `GET`
- **URL:** `/api/health/ready`
- **Access:** Public
- **Description:** Verifies database replica set readiness for transactions.

#### Success Response (`200 OK`)
```json
{
  "ready": true
}
```

---

## 11. Complete Endpoint Summary Matrix

| Method | Endpoint | Access Role | Description |
|--------|----------|-------------|-------------|
| **Authentication** | | | |
| `POST` | `/api/auth/sign-up/email` | Guest | Register new passenger account |
| `POST` | `/api/auth/sign-in/email` | Guest | Sign in with email and password |
| `POST` | `/api/auth/sign-out` | Authenticated | Sign out and revoke active session |
| `GET` | `/api/auth/get-session` | Public | Inspect current user and session |
| `GET` | `/api/auth/verify-email` | Public | Verify email address via token |
| `POST` | `/api/auth/forget-password` | Public | Send password reset token email |
| `POST` | `/api/auth/reset-password` | Public | Reset password with token |
| **Search & Stations** | | | |
| `GET` | `/api/v1/stations` | Public | List active railway stations |
| `GET` | `/api/v1/trips` | Public | Search trips between stations on travel date |
| `GET` | `/api/v1/trips/:id` | Public | Get full trip details and stop schedule |
| **Seats & Availability** | | | |
| `GET` | `/api/v1/trips/:id/seats` | Public | Real-time seat segment availability grid |
| **Bookings & Holds** | | | |
| `POST` | `/api/v1/bookings` | Passenger (Verified) | Create 10-minute seat hold reservation |
| `PATCH` | `/api/v1/bookings/:id/passengers` | Passenger (Owner) | Attach traveller details to held booking |
| `GET` | `/api/v1/bookings` | Passenger | List current passenger's bookings |
| `GET` | `/api/v1/bookings/:id` | Owner / Operator / Admin | Get booking details by ID |
| `GET` | `/api/v1/bookings/pnr/:pnr` | Owner / Admin | Lookup booking by PNR |
| `DELETE`| `/api/v1/bookings/:id/hold` | Passenger (Owner) | Early release of temporary seat hold |
| **Payments (SSLCommerz)** | | | |
| `POST` | `/api/v1/bookings/:id/payments` | Passenger (Owner) | Initiate SSLCommerz hosted checkout |
| `POST` | `/api/v1/payments/sslcommerz/success` | Public (Gateway POST) | SSLCommerz browser success return callback |
| `POST` | `/api/v1/payments/sslcommerz/fail` | Public (Gateway POST) | SSLCommerz browser failure return callback |
| `POST` | `/api/v1/payments/sslcommerz/cancel` | Public (Gateway POST) | SSLCommerz browser cancellation return callback |
| `POST` | `/api/v1/payments/sslcommerz/ipn` | Public (SSLCommerz Webhook) | SSLCommerz Instant Payment Notification |
| **Payment Remediation & Refunds** | | | |
| `POST` | `/api/v1/admin/payments/:id/refund` | Admin | Initiate SSLCommerz payment refund |
| `GET` | `/api/v1/admin/refunds` | Admin | List refunds and remediation cases |
| **Railway Management (Operator)** | | | |
| `POST` | `/api/v1/operator/trains` | Operator / Admin | Create train (fixed 100 seats) |
| `GET` | `/api/v1/operator/trains` | Operator / Admin | List all trains |
| `POST` | `/api/v1/operator/routes` | Operator / Admin | Create new versioned route with stops |
| `POST` | `/api/v1/operator/trips` | Operator / Admin | Schedule dated trip with 100 seats |
| `GET` | `/api/v1/operator/trips/:id/occupancy` | Operator / Admin | View segment-level occupancy breakdown |
| `GET` | `/api/v1/operator/trips/:id/bookings` | Operator / Admin | View passenger booking manifest for trip |
| **Administration** | | | |
| `GET` | `/api/v1/admin/overview` | Admin | Aggregated dashboard stats and recent bookings |
| `POST` | `/api/v1/admin/stations` | Admin | Create new railway station |
| `PATCH` | `/api/v1/admin/stations/:id` | Admin | Update station details or active flag |
| `GET` | `/api/v1/admin/users` | Admin | List users across platform |
| `PATCH` | `/api/v1/admin/users/:id/role` | Admin | Assign user role (passenger/operator/admin) |
| `GET` | `/api/v1/admin/bookings/search` | Admin | Search bookings by PNR, email, or phone |
| `GET` | `/api/v1/admin/audit-events` | Admin | Query append-only audit event log |
| **Health** | | | |
| `GET` | `/api/health` | Public | Liveness probe & database ping |
| `GET` | `/api/health/ready` | Public | Readiness probe for database transactions |
