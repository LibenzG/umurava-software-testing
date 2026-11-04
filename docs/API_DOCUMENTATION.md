# Umurava REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** `Bearer <JWT_TOKEN>` in HTTP `Authorization` header  
**Response Structure:** Standardized `{ success: boolean, message: string, data?: any, errors?: any[] }`  

---

## 1. System & Reference Endpoints

### `GET /api/health`
Health check and system environment metadata.
- **Access:** Public

### `GET /api/districts`
Returns all 30 Rwandan administrative districts grouped by province.
- **Access:** Public

---

## 2. Authentication & Roles (`/api/auth`)

### `POST /api/auth/register`
Registers a new Client or Artisan account.
- **Access:** Public (Rate Limited)
- **Role Restrictions:** Only `CLIENT` or `ARTISAN` can be registered. `ADMIN` accounts via this endpoint are rejected.
- **Artisan Registration:** Automatically creates an `ArtisanProfile` record with `verificationStatus: "PENDING"`.

### `POST /api/auth/login`
Authenticates a user and issues a 7-day JWT token.
- **Access:** Public (Rate Limited)
- **Accepts:** Email address or Rwandan phone (`+2507...` or `07...`) and password.
- **Error:** Generic `"Invalid email or password."` to prevent user enumeration.

### `GET /api/auth/me`
Retrieves current authenticated user's profile.
- **Access:** Authenticated (`Bearer <JWT>`)

### `PATCH /api/auth/me`
Updates user profile fields (Full Name, Phone, Avatar).
- **Access:** Authenticated (`Bearer <JWT>`)

### `POST /api/auth/change-password`
Changes current account password.
- **Access:** Authenticated (`Bearer <JWT>`)

### RBAC Test Routes
- `GET /api/auth/test/client` (Requires `CLIENT` role)
- `GET /api/auth/test/artisan` (Requires `ARTISAN` role)
- `GET /api/auth/test/admin` (Requires `ADMIN` role)

---

## 3. Categories (`/api/categories`)

### `GET /api/categories`
Lists all active trade categories with approved artisan counts.
- **Access:** Public
- **Query Params:** `includeInactive=true` (Admin only)
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Categories retrieved successfully.",
    "data": [
      {
        "id": "uuid",
        "name": "Electrical Installation & Repair",
        "slug": "electrical",
        "description": "Certified domestic and commercial wiring...",
        "icon": "Zap",
        "isActive": true,
        "_count": { "artisanProfiles": 6 }
      }
    ]
  }
  ```

### `POST /api/categories`
Creates a new trade category.
- **Access:** Admin only (`ADMIN` role)
- **Payload:** `{ "name": "HVAC", "slug": "hvac", "description": "Air conditioning", "icon": "Wind" }`

### `PATCH /api/categories/:id`
Updates category details or status.
- **Access:** Admin only (`ADMIN` role)

### `DELETE /api/categories/:id`
Deletes an unused category. If active artisans are currently linked to the category, it automatically sets `isActive: false` (deactivation) instead of hard-deleting to preserve profile integrity.
- **Access:** Admin only (`ADMIN` role)

---

## 4. Artisans (`/api/artisans`)

### `GET /api/artisans`
Search and filter verified artisans with sorting and pagination.
- **Access:** Public
- **Privacy Guarantee:** Only `APPROVED` and active artisans are returned. Rwandan National ID and private phone numbers are **never** exposed in this response.
- **Query Parameters:**
  | Parameter | Type | Description |
  |---|---|---|
  | `category` | String | Category slug (e.g. `electrical`) or UUID |
  | `district` | String | 1 of Rwanda's 30 districts (e.g. `Gasabo`) |
  | `minPrice` | Integer | Minimum starting price in RWF |
  | `maxPrice` | Integer | Maximum starting price in RWF |
  | `minRating`| Float | Minimum star rating (e.g. `4.5`) |
  | `search` | String | Keyword match on artisan name, bio, or category |
  | `availableDate` | String | ISO Date (`YYYY-MM-DD`) filtering available day of week |
  | `sortBy` | Enum | `rating` (default), `price_asc`, `price_desc`, `experience`, `newest` |
  | `page` | Integer | Page number (default: 1) |
  | `limit` | Integer | Page size (default: 10, max: 50) |
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Artisans retrieved successfully.",
    "data": {
      "artisans": [
        {
          "id": "uuid",
          "userId": "uuid",
          "categoryId": "uuid",
          "bio": "Certified master electrician with 6 years experience...",
          "yearsOfExperience": 6,
          "district": "Gasabo",
          "sector": "Kimironko",
          "priceType": "HOURLY",
          "startingPrice": 15000,
          "verificationStatus": "APPROVED",
          "averageRating": 4.9,
          "totalReviews": 12,
          "user": {
            "id": "uuid",
            "fullName": "Jean-Luc Habimana",
            "avatarUrl": "https://..."
          },
          "category": {
            "name": "Electrical Installation & Repair",
            "slug": "electrical"
          },
          "portfolioImages": []
        }
      ],
      "pagination": {
        "total": 4,
        "page": 1,
        "limit": 10,
        "totalPages": 1
      }
    }
  }
  ```

### `GET /api/artisans/:id`
Full public profile details, portfolio images, and working availability.
- **Access:** Public
- **Privacy Guarantee:** National ID is completely omitted; phone is omitted until a booking is accepted.
- **Response `200 OK`:** Full profile with portfolio gallery, availability slots, and client reviews.

### `GET /api/artisans/me`
Retrieves own artisan management profile.
- **Access:** Authenticated Artisan (`ARTISAN` role)
- **Features:** Returns uploaded portfolio, certificates, and **masked National ID** (`1199*********123`).

### `PATCH /api/artisans/me`
Updates own artisan profile, pricing, district, sector, or bio.
- **Access:** Authenticated Artisan (`ARTISAN` role)

### `POST /api/artisans/me/portfolio`
Uploads a work photo to the artisan's portfolio gallery.
- **Access:** Authenticated Artisan (`ARTISAN` role)
- **Content-Type:** `multipart/form-data`
- **Field:** `image` (File: JPG, PNG, WEBP, Max 5MB)
- **Optional Form Fields:** `title`, `caption`
- **Limit:** Maximum 10 portfolio photos per artisan.

### `DELETE /api/artisans/me/portfolio/:id`
Deletes a portfolio photo from DB and filesystem.
- **Access:** Authenticated Artisan (Enforces ownership: an artisan can only delete their own image).

### `POST /api/artisans/me/certificates`
Uploads TVET or vocational certification document for admin auditing.
- **Access:** Authenticated Artisan (`ARTISAN` role)
- **Content-Type:** `multipart/form-data`
- **Field:** `file` (File: PDF, JPG, PNG, Max 5MB)
- **Form Fields:** `title` (required), `issuingOrg`, `issueYear`
- **Status:** Saved with `verificationStatus: "PENDING"` until approved in Admin Panel.

---

## 5. Availability & Schedule Engine (`/api/artisans`)

### `GET /api/artisans/:id/availability?date=YYYY-MM-DD`
Calculates free time windows and discrete bookable 1-hour slots for an artisan on a specific date.
- **Access:** Public
- **Query Parameters:** `date` (format: `YYYY-MM-DD`, required)
- **Engine Logic:**
  1. Checks if date is marked as an artisan `DateExclusion` (day off). If so, returns `isDayOff: true`, `isAvailable: false`, and `freeWindows: []`.
  2. Queries recurring weekly slots for that weekday (`0=Sunday ... 6=Saturday`).
  3. Queries active bookings (`PENDING`, `ACCEPTED`, `IN_PROGRESS`) and subtracts them from working windows.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Artisan availability retrieved",
    "data": {
      "date": "2026-11-10",
      "dayOfWeek": 2,
      "isAvailable": true,
      "isWorkingDay": true,
      "freeWindows": [
        { "startTime": "08:00", "endTime": "11:00" },
        { "startTime": "13:00", "endTime": "17:00" }
      ],
      "availableSlots": ["08:00", "09:00", "10:00", "13:00", "14:00", "15:00", "16:00"],
      "bookedSlots": [
        { "startTime": "11:00", "endTime": "13:00" }
      ]
    }
  }
  ```

### `GET /api/artisans/me/availability`
Retrieves own weekly recurring slots and upcoming days off.
- **Access:** Authenticated (`ARTISAN` role)

### `PUT /api/artisans/me/availability/slots`
Replaces weekly recurring working hours.
- **Access:** Authenticated (`ARTISAN` role)
- **Payload:**
  ```json
  {
    "slots": [
      { "dayOfWeek": 1, "startTime": "08:00", "endTime": "17:00", "isAvailable": true },
      { "dayOfWeek": 2, "startTime": "08:00", "endTime": "17:00", "isAvailable": true }
    ]
  }
  ```

### `POST /api/artisans/me/availability/exclusions`
Adds a specific calendar day off (date exclusion).
- **Access:** Authenticated (`ARTISAN` role)
- **Payload:** `{ "date": "2026-11-20", "reason": "Family wedding" }`

### `DELETE /api/artisans/me/availability/exclusions/:id`
Removes a scheduled day off.
- **Access:** Authenticated (`ARTISAN` role)

---

## 6. Bookings & Status Transitions (`/api/bookings`)

### `POST /api/bookings`
Creates a service appointment request with double-booking prevention.
- **Access:** Authenticated (`CLIENT` role only)
- **Validations:**
  - Appointment cannot be in the past (CAT UTC+2).
  - Slot must fall inside artisan's active weekly hours.
  - Date must not be marked as an artisan day off.
  - Artisan must be `APPROVED` and active.
  - Clients cannot book themselves.
- **Concurrency & Overlap Engine:**
  - Runs inside an atomic database transaction (`prisma.$transaction`).
  - Checks condition: `(newStart < existingEnd AND newEnd > existingStart)` against active bookings (`PENDING`, `ACCEPTED`, `IN_PROGRESS`) where `deletedAt IS NULL`.
  - Returns `409 Conflict` if an overlap is detected.
- **Payload:**
  ```json
  {
    "artisanProfileId": "uuid",
    "scheduledDate": "2026-11-10",
    "startTime": "09:00",
    "endTime": "11:00",
    "jobDescription": "Full breaker panel rewiring and surge protection installation",
    "address": "KG 14 Ave, House 22",
    "district": "Gasabo",
    "sector": "Kimironko"
  }
  ```
- **Response `201 Created`:**
  - Generates `bookingNumber` (e.g. `UMR-2026-A1B2`).
  - Stores `agreedPrice` in RWF as integer.
  - Dispatches `Notification` to artisan.
  - Masks phone numbers (`null`) since status is initial `PENDING`.

### `GET /api/bookings`
List user bookings with pagination and status filters.
- **Access:** Authenticated (Client sees own, Artisan sees own, Admin sees all)
- **Query Parameters:** `status` (optional), `page` (default 1), `limit` (default 10)
- **Privacy Rule:** Phone numbers remain masked unless status is `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED`.

### `GET /api/bookings/:id`
Retrieves appointment details.
- **Access:** Booking participants (Client or Artisan) and Admin only (403 for other users).
- **Phone Unlock:** Exposes the other party's phone number once `ACCEPTED` or beyond.

### `PATCH /api/bookings/:id/status`
Enforces strict lifecycle state machine transitions.
- **Allowed Transitions:**
  - `PENDING -> ACCEPTED` (Artisan only)
  - `PENDING -> DECLINED` (Artisan only, saves `declinedReason`)
  - `ACCEPTED -> IN_PROGRESS` (Artisan only)
  - `IN_PROGRESS -> COMPLETED` (Artisan only)
  - `PENDING or ACCEPTED -> CANCELLED` (Client or Artisan, saves `cancellationReason`)
  - Admin can transition to any valid status.
  - Any invalid transition attempt returns `400 Bad Request`.
- **Automatic Notification Dispatch:** Dispatches real-time `Notification` record to client/artisan.

### `DELETE /api/bookings/:id`
Soft-deletes a booking record (`deletedAt: new Date()`). Financial records and audit logs survive. Never hard deletes.

---

---

## 7. Notifications (`/api/notifications`)

### `GET /api/notifications`
Returns recent user notifications and unread counter (`unreadCount`).
- **Access:** Authenticated

### `PATCH /api/notifications/:id/read`
Marks a single notification as read.
- **Access:** Authenticated

### `PATCH /api/notifications/read-all`
Marks all notifications as read for current user.
- **Access:** Authenticated

---

## 8. In-App Booking Chat (`/api/bookings/:id/messages`)

### `GET /api/bookings/:id/messages`
Retrieves chronological message thread for a booking.
- **Access:** Booking participants (Client or Artisan) or Admin (Admin is read-only).
- **Status Gating:** Chat is open only for `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` bookings. Returns `400` if `PENDING` or `DECLINED`.
- **Query Parameters:** `page` (default 1), `limit` (default 50). Ordered oldest first (`createdAt: asc`).
- **Metadata Returned:** Includes `isReadOnly: boolean` (true for `COMPLETED`, `CANCELLED`, or when viewed by Admin).

### `POST /api/bookings/:id/messages`
Sends a message within a booking discussion.
- **Access:** Booking participants only (`CLIENT` or `ARTISAN`). Admin receives `403` (read-only).
- **Read-Only Enforced:** Rejected with `400` if booking status is `COMPLETED` or `CANCELLED`.
- **Validation:** 1 to 1000 characters, trimmed, rejected if empty.
- **Security:** Content is sanitized against XSS (HTML character escaping) prior to database persistence.
- **Anti-Spam / Notification Rule:** Dispatches a `NEW_MESSAGE` notification only if the recipient does not already have an unread notification for this booking. Rate limited to 1 message per 500ms.

### `PATCH /api/bookings/:id/messages/read`
Marks all received unread messages and related chat notifications in this booking as `isRead: true`.
- **Access:** Booking participants.

---

## 9. Payments (Simulated) (`/api/bookings/:id/payments` & `/api/payments`)

All financial endpoints and responses are strictly labeled as **"SIMULATED"** for the AUCA Software Modeling academic project.

### `POST /api/bookings/:id/payments/initiate`
Initiates or executes payment for a completed booking.
- **Access:** `CLIENT` only (the booking owner).
- **Lifecycle Rule:** Payable **only** when booking status is `COMPLETED`. Returns `400` for `PENDING`, `ACCEPTED`, `IN_PROGRESS`, `DECLINED`, or `CANCELLED`.
- **Server-Enforced Amount:** The settlement amount is strictly retrieved from `booking.agreedPrice`. Any client-supplied amount is ignored to eliminate tampering vulnerabilities.
- **Idempotency:** If the booking has already been marked as `PAID`, initiation is rejected with `400`.
- **Supported Methods:** `MTN_MOMO`, `AIRTEL_MONEY`, `CASH`.
- **Rwandan Mobile Money Validation:**
  - `MTN_MOMO`: Requires valid MTN Rwanda subscriber prefix (`078` or `079`).
  - `AIRTEL_MONEY`: Requires valid Airtel Rwanda subscriber prefix (`072` or `073`).
- **Simulation Failure Flag:** Passing `simulateFailure: true` or a phone number ending in `000` triggers simulated failure (`FAILED` status, failureReason recorded).
- **Cash Flow:** Sets status to `PENDING` awaiting physical cash handover confirmation by the artisan.

### `POST /api/bookings/:id/payments/confirm-cash`
Confirms physical receipt of cash by the artisan.
- **Access:** `ARTISAN` only (must be the assigned artisan on the booking).
- **Behavior:** Transitions payment status to `PAID`, records `paidAt`, generates unique `CASH-RW-...` reference, and dispatches confirmation notification to client.

### `GET /api/bookings/:id/payment`
Retrieves receipt breakdown for a booking.
- **Access:** Booking participants or Admin.
- **Includes:** Printable receipt attributes, transaction reference, amount in RWF, method, status, timestamp, and simulation labels.

### `GET /api/payments`
Returns user payment history.
- **Access:** Authenticated (Client sees payments made, Artisan sees payments received, Admin sees all).
- **Query Parameters:** `page`, `limit`, `status`.

---

## 10. Reviews & Ratings (`/api/bookings/:id/reviews`, `/api/reviews`, `/api/artisans/:id/reviews`)

### `POST /api/bookings/:id/reviews`
Submits a verified client review for a completed appointment.
- **Access:** `CLIENT` only (the client on the booking).
- **Lifecycle Constraint:** Booking status must be `COMPLETED`.
- **Uniqueness:** Exactly 1 review per completed booking (`bookingId` is unique).
- **Payload:** `rating` (Integer 1 to 5), `comment` (5 to 500 characters).
- **Atomic Recalculation:** Updates the review and recomputes the artisan's `averageRating` and `totalReviews` in an atomic database transaction.
- **Notification:** Dispatches `REVIEW_SUBMITTED` notification to artisan.

### `POST /api/reviews/:id/reply`
Artisan posts a single public response to a client review.
- **Access:** `ARTISAN` only (owner of the reviewed artisan profile).
- **Constraint:** Maximum 1 reply per review (subsequent attempts return `400`).
- **Payload:** `reply` (3 to 500 characters).

### `PATCH /api/reviews/:id/hide`
Admin moderation to hide abusive or inappropriate reviews.
- **Access:** `ADMIN` only.
- **Payload:** `isHidden` (boolean), `reason` (string).
- **Recalculation:** Recomputes `averageRating` and `totalReviews` on the artisan profile, **strictly excluding** any review where `isHidden = true`.

### `GET /api/artisans/:id/reviews`
Public list of verified client reviews for an artisan.
- **Access:** Public.
- **Visibility:** Hidden reviews are excluded by default (only visible to Admin).
- **Query Parameters:** `page` (default 1), `limit` (default 10).

---

## 11. Admin Panel & Moderation (`/api/admin`)

All endpoints under `/api/admin` strictly enforce `authenticate` and `authorize('ADMIN')`. Requests from non-admin users return `403 Forbidden`.

### `GET /api/admin/stats`
Retrieves platform-wide aggregations and performance metrics.
- **Access:** Admin only
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Admin metrics loaded successfully",
    "data": {
      "users": { "total": 19, "byRole": { "CLIENT": 10, "ARTISAN": 8, "ADMIN": 1 } },
      "artisans": { "total": 8, "byStatus": { "PENDING": 1, "APPROVED": 7, "REJECTED": 0 } },
      "bookings": { "total": 6, "byStatus": { "COMPLETED": 2, "IN_PROGRESS": 1, "ACCEPTED": 1, "PENDING": 2 } },
      "revenue": {
        "totalRwf": 75000,
        "formatted": "75,000 RWF",
        "isSimulated": true,
        "notice": "SIMULATED TRANSACTIONS (AUCA Class Project Demo)"
      },
      "topArtisans": [...],
      "recentBookings": [...]
    }
  }
  ```

### `GET /api/admin/artisans`
Lists artisan profiles for verification review.
- **Access:** Admin only
- **Privacy Rule:** Unlike public endpoints, this admin endpoint returns the **UNMASKED 16-digit Rwandan National ID** (`nationalIdNumber`) for identity verification.
- **Query Parameters:** `status` (`ALL`, `PENDING`, `APPROVED`, `REJECTED`), `page`, `limit`.

### `PATCH /api/admin/artisans/:id/verify`
Approves or rejects an artisan profile.
- **Access:** Admin only
- **Payload:**
  - Approving: `{ "status": "APPROVED", "notes": "Optional approval comment" }`
  - Rejecting: `{ "status": "REJECTED", "rejectionReason": "Mandatory reason, min 5 chars" }`
- **Behavior:** Updates profile status, persists notes/rejectionReason, and dispatches an in-app notification to the artisan. Approved profiles become immediately discoverable in public search; rejected profiles remain hidden.

### `PATCH /api/admin/certificates/:id/verify`
Audits and approves or rejects an uploaded TVET/RTB certificate.
- **Access:** Admin only
- **Payload:**
  - `{ "status": "APPROVED" }` or `{ "status": "REJECTED", "rejectionReason": "Reason, min 5 chars" }`
- **Behavior:** Updates certificate verification status and notifies the artisan.

### `GET /api/admin/users`
Lists and searches all platform users.
- **Access:** Admin only
- **Query Parameters:** `search` (name, email, or phone), `role` (`CLIENT`, `ARTISAN`, `ADMIN`), `isActive` (`true` or `false`), `page`, `limit`.

### `PATCH /api/admin/users/:id/status`
Soft activates or deactivates a user account.
- **Access:** Admin only
- **Payload:** `{ "isActive": false }` or `{ "isActive": true }`
- **Self-Deactivation Guard:** An administrator cannot deactivate their own account; attempts return `400 Bad Request`.
- **Enforcement:** Inactive users cannot log in and have active sessions blocked.

### `GET /api/admin/reviews`
Lists all reviews across the platform for administrative moderation.
- **Access:** Admin only
- **Query Parameters:** `isHidden` (`true` or `false`), `page`, `limit`.
- **Includes:** Reviews with their moderation status and `hiddenReason`.

