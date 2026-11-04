# Software Requirements Specification (SRS)
## Umurava: Community Skilled Labor & Artisan Booking System

**Course:** Software Modeling & Architecture  
**Course Code:** SE 320 / SWE 401  
**Institution:** Adventist University of Central Africa (AUCA) — Kigali, Rwanda  
**Faculty:** Faculty of Information Technology  
**Department:** Software Engineering  
**Version:** 2.0 (Software Modeling Project Standard)  
**Date:** Academic Year 2026  

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) establishes the complete functional and non-functional requirements, architectural models, and behavioral specifications for **Umurava** (Kinyarwanda for *"Diligence"* or *"Zeal"*). Umurava is an artisan marketplace and service management platform engineered to connect households and businesses across Rwanda with certified, background-vetted artisans (electricians, plumbers, carpenters, tailors, masons, painters, and welders).

### 1.2 Document Conventions
- **Requirement IDs:** Functional requirements follow the notation `FR-[DOMAIN]-[NUMBER]` (e.g., `FR-BKG-01`).
- **Non-Functional Requirement IDs:** Follow `NFR-[CATEGORY]-[NUMBER]` (e.g., `NFR-SEC-01`).
- **Use Case IDs:** Follow `UC-[NUMBER]` (e.g., `UC-01`).
- **Currency:** All monetary figures are denominated strictly as integer Rwandan Francs (`RWF`), without decimal cent subdivisions.
- **Timezone:** Timestamps are recorded in Coordinated Universal Time (`UTC`) at persistence and presented in Africa/Kigali Time (`CAT`, UTC+2).

### 1.3 Intended Audience
This document is authored for software engineering faculty evaluators, systems architects, student developers, and academic reviewers participating in the Software Modeling & Architecture curriculum.

### 1.4 Project Scope
Umurava formalizes informal-economy skilled labor through:
1. **Verified Artisan Profiles:** Integration of 16-digit Rwandan National Identification Numbers (NID) and Rwanda TVET Board (RTB) vocational certifications.
2. **Conflict-Free Booking Engine:** Strict concurrency controls preventing double-bookings.
3. **Transparent Financial Settlements:** Simulated mobile money (MTN MoMo / Airtel Money) with non-cascading accounting retention (`onDelete: Restrict`).
4. **Verified Ratings:** Authentic feedback restricted strictly to completed, paid bookings.

### 1.5 References
- [UML Diagrams Specification](file:///c:/Users/user/Desktop/UMURAVA/docs/UML_DIAGRAMS.md)
- [Entity-Relationship Diagram & Data Dictionary](file:///c:/Users/user/Desktop/UMURAVA/docs/ER_DIAGRAM.md)
- [REST API Documentation](file:///c:/Users/user/Desktop/UMURAVA/docs/API_DOCUMENTATION.md)
- [Imagery & Cultural Attribution](file:///c:/Users/user/Desktop/UMURAVA/docs/IMAGE_CREDITS.md)

---

## 2. Overall Description

### 2.1 Product Perspective & Context
In Rwanda, urban households and commercial establishments frequently experience difficulty securing reliable skilled technicians for urgent maintenance. Conversely, skilled tradespeople face irregular income. Umurava establishes a structured digital bridge matching clients to vetted local professionals across Rwanda’s 30 districts, starting with Kigali's three urban districts: Gasabo, Kicukiro, and Nyarugenge.

```
+-------------------------------------------------------------------+
|                        UMURAVA WEB CLIENT                         |
|  (React 18 + Vite + Tailwind CSS + Lucide Icons + Axios REST API) |
+---------------------------------+---------------------------------+
                                  | HTTP / JSON (Bearer JWT)
+---------------------------------v---------------------------------+
|                       NODE.JS / EXPRESS API                       |
|   (Authentication, RBAC, Booking Engine, Concurrency, MoMo Sim)   |
+---------------------------------+---------------------------------+
                                  | Prisma Client (ORM)
+---------------------------------v---------------------------------+
|                         STORAGE ENGINE                            |
|    (SQLite for Local Modeling; Portable to PostgreSQL / MySQL)    |
+-------------------------------------------------------------------+
```

### 2.2 User Classes and Characteristics
- **Client (*Umukiriya*):** Individual or corporate customer seeking skilled domestic or commercial maintenance. Requires simple discovery, transparent pricing, verified credential visibility, and secure booking.
- **Artisan (*Umukozi w'umwuga*):** Independent craftsman or technician certified in electrical, plumbing, carpentry, masonry, tailoring, painting, or welding. Requires schedule autonomy, clear job requests, and earnings tracking.
- **System Administrator (*Umuyobozi*):** Academic or institutional moderator overseeing artisan National ID vetting, TVET certificate approvals, category definitions, and audit integrity.

### 2.3 Operating Environment & Tech Stack
- **Frontend Engine:** React 18 with Vite build tooling, React Router DOM v6.
- **Styling Architecture:** Tailwind CSS with a customized Rwandan jewel-tone aesthetic palette.
- **Backend Application Server:** Node.js (ES Modules) with Express 4.x.
- **Data Persistence:** Prisma ORM 5.x with SQLite in development, readily portable to PostgreSQL.
- **Security & Validation:** Helmet security headers, Express Rate Limit, bcryptjs (10 rounds), jsonwebtoken (JWT), Zod schema validators.

### 2.4 Design and Implementation Constraints
1. **Rwandan Currency Integrity:** All pricing and payments must be represented as integers in RWF. No floating-point or fractional decimals are permitted.
2. **Double-Booking Prevention:** Concurrency checks must execute inside an ACID transaction using the interval formula:
   $$\text{NewStart} < \text{ExistingEnd} \land \text{NewEnd} > \text{ExistingStart}$$
3. **Data Preservation & Audit Trail:** Deletion of users and bookings must be soft (`deletedAt` timestamp). Financial payment records must utilize `onDelete: Restrict` so payment history is never purged.
4. **Cultural & Gender Authenticity:** Visual identity, stock photos, and avatars must accurately represent Black African (Rwandan) individuals matching trade and gender roles.
5. **National ID Privacy:** Artisan 16-digit National ID numbers must never be exposed over public search or detail endpoints; they are restricted to admin audit views and masked in UI displays.

---

## 3. Specific Functional Requirements

### 3.1 Authentication & User Management (FR-AUTH)
- **FR-AUTH-01:** System shall permit registration for `CLIENT` and `ARTISAN` roles. Public registration for `ADMIN` shall be strictly forbidden.
- **FR-AUTH-02:** Passwords shall be salted and hashed using bcrypt (cost factor 10) prior to storage.
- **FR-AUTH-03:** Phone numbers shall validate against official Rwandan mobile telephone formatting (`+2507[2389][0-9]{7}`).
- **FR-AUTH-04:** Login shall authenticate email/phone and password, returning a signed JWT with 7-day expiration and a sanitized user payload (excluding password hash).
- **FR-AUTH-05:** Inactive (`isActive: false`) or soft-deleted (`deletedAt != null`) accounts shall be rejected during login with a generic error message.

### 3.2 Artisan Profiles & Credentials (FR-ART)
- **FR-ART-01:** Registering as an artisan shall automatically spawn an associated `ArtisanProfile` with `verificationStatus: PENDING`.
- **FR-ART-02:** Artisans can configure biography, years of experience, primary trade category, Rwandan district (1 of 30), sector, address, and pricing model (`HOURLY` or `FIXED`).
- **FR-ART-03:** Artisans may upload multiple portfolio images showcasing completed works.
- **FR-ART-04:** Artisans may submit TVET/RTB vocational certificates for administrative review.
- **FR-ART-05:** Only artisans with `verificationStatus: APPROVED` and `isActive: true` shall be publicly discoverable.

### 3.3 Search & Category Catalog (FR-SCH)
- **FR-SCH-01:** System shall provide 7 core artisanal categories: Electrical, Plumbing, Carpentry, Masonry, Tailoring, Painting, and Welding.
- **FR-SCH-02:** Artisans can be searched and filtered by: trade category, district, maximum price, minimum rating, and text keyword (name/bio).
- **FR-SCH-03:** Search responses shall be paginated (`page`, `limit`, `total`) and sortable by rating, starting price, years of experience, or date added.

### 3.4 Availability & Schedule Management (FR-AVL)
- **FR-AVL-01:** Artisans can configure weekly recurring working slots (`dayOfWeek`: 0=Sunday to 6=Saturday) with start and end times in 24-hour `HH:mm` format.
- **FR-AVL-02:** Artisans can record specific calendar date exclusions (`DateExclusion`) for days off, public holidays, or maintenance.
- **FR-AVL-03:** Endpoint `GET /api/artisans/:id/availability?date=YYYY-MM-DD` shall compute effective free time windows after excluding existing active bookings (`PENDING`, `ACCEPTED`, `IN_PROGRESS`) and date exclusions.

### 3.5 Booking & Overlap Prevention (FR-BKG)
- **FR-BKG-01:** Clients can initiate a booking specifying: `artisanProfileId`, `scheduledDate`, `startTime`, `endTime`, `jobDescription`, `address`, and `district`.
- **FR-BKG-02:** System shall enforce that booking dates are not in the past and requested times fit inside the artisan's configured schedule.
- **FR-BKG-03 (Double-Booking Elimination):** Inside a database transaction, system shall reject any booking overlapping an existing active booking with HTTP 409 Conflict.
- **FR-BKG-04 (Status State Machine):** Allowed status transitions shall strictly enforce:
  - `PENDING` $\rightarrow$ `ACCEPTED` or `DECLINED` (Artisan action)
  - `ACCEPTED` $\rightarrow$ `IN_PROGRESS` (Artisan action)
  - `IN_PROGRESS` $\rightarrow$ `COMPLETED` (Artisan action)
  - `PENDING` or `ACCEPTED` $\rightarrow$ `CANCELLED` (Client or Artisan action with mandatory reason)

### 3.6 Payments & Financial Settlement (FR-PAY)
- **FR-PAY-01:** Clients may settle completed or accepted bookings via simulated MTN Mobile Money, Airtel Money, or Cash on Completion.
- **FR-PAY-02:** The `Payment` record shall maintain a unique 1:1 relationship with `Booking` and enforce `onDelete: Restrict`.
- **FR-PAY-03:** Payment transactions generate a unique reference token (e.g., `MOMO-RW-YYYY-XXXX`).

### 3.7 Verified Ratings & Reviews (FR-REV)
- **FR-REV-01:** Only clients who have completed a booking (`status: COMPLETED`) with an artisan may submit a rating (1 to 5 stars) and feedback comment.
- **FR-REV-02:** Exactly one review is permitted per booking (`bookingId` is unique in `Review`).
- **FR-REV-03:** System shall automatically recalculate the artisan's `averageRating` and `totalReviews` inside a database transaction upon review creation.

### 3.8 Administration & Moderation (FR-ADM)
- **FR-ADM-01 (Artisan Verification Queue):** Administrators can view all pending artisan submissions, displaying the full unmasked 16-digit Rwandan National ID (*Indangamuntu*), contact info, and attached vocational certificates.
- **FR-ADM-02 (Artisan Approval & Rejection):** Administrators can approve or reject pending artisans. Approvals immediately publish the profile to public directory search; rejections require a mandatory feedback reason ($\ge 5$ characters), trigger an in-app notification to the artisan, and keep the profile hidden from public search.
- **FR-ADM-03 (Certificate Audit):** Administrators can individually approve or reject uploaded TVET/RTB vocational certificates with mandatory rejection notes.
- **FR-ADM-04 (User Management & Soft Deactivation):** Administrators can search and filter all registered users, and perform soft account deactivation or reactivation. System enforces that an administrator cannot deactivate their own active account.
- **FR-ADM-05 (Trade Category Catalog):** Administrators can create new trade categories, modify attributes, and delete unused categories. Categories referenced by existing artisans are automatically deactivated (`isActive: false`) rather than hard-deleted to preserve profile integrity.
- **FR-ADM-06 (Review Moderation):** Administrators can list all submitted client reviews (including hidden ones) and hide inappropriate or abusive reviews. Hiding or unhiding a review atomically recalculates the artisan's `averageRating` and `totalReviews`.
- **FR-ADM-07 (Platform Metrics & Aggregations):** Administrators can view real-time platform statistics including total users grouped by role, artisans grouped by verification status, bookings by status, total completed payment volume in RWF (explicitly labeled as simulated), top 5 rated artisans, and recent booking activity.

---

## 4. Detailed Use Case Descriptions

### Use Case UC-01: Create Skilled Labor Booking
- **Primary Actor:** Client (*Umukiriya*)
- **Preconditions:** Client is authenticated with an active account; artisan profile is `APPROVED`.
- **Trigger:** Client clicks "Book Service" on the artisan profile page.
- **Main Success Scenario:**
  1. Client navigates to artisan profile and selects desired date.
  2. System queries artisan's available time windows for that date and displays selectable hours.
  3. Client selects start time (e.g. `09:00`), end time (e.g. `11:00`), enters Kigali address and job description.
  4. System computes estimated cost based on artisan's hourly or fixed price rate in RWF.
  5. Client clicks "Submit Booking Request".
  6. System begins a database transaction.
  7. System confirms artisan has no date exclusion on selected date and slot is inside weekly working hours.
  8. System performs interval overlap check:
     $$\text{startTime} < \text{existingEnd} \land \text{endTime} > \text{existingStart}$$
  9. System finds no conflict, generates unique booking number (`UMR-2026-XXXX`), sets status to `PENDING`, and commits transaction.
  10. System creates an in-app notification for the artisan.
  11. Frontend redirects client to booking summary with confirmation banner.
- **Extensions / Alternative Flows:**
  - *7a. Date exclusion exists:* System aborts request, returning HTTP 400 stating artisan is unavailable on that day.
  - *8a. Overlap detected:* An existing booking conflicts with the requested window. System aborts transaction and returns HTTP 409 Conflict. Client UI displays an alert and highlights alternative open slots.

---

### Use Case UC-02: Manage Artisan Weekly Availability & Exclusions
- **Primary Actor:** Artisan (*Umukozi w'umwuga*)
- **Preconditions:** Artisan is authenticated; role is `ARTISAN`.
- **Trigger:** Artisan opens the "Availability & Hours" tab on their Artisan Dashboard.
- **Main Success Scenario:**
  1. System displays weekly schedule (Monday–Sunday) with current start/end hours and toggles.
  2. Artisan toggles days, updates working hours (e.g. Monday–Friday 08:00 to 17:00, Saturday 09:00 to 14:00).
  3. Artisan adds a date exclusion for an upcoming holiday with reason "Family Day Off".
  4. Artisan clicks "Save Schedule".
  5. System validates 24-hour time formatting (`startTime < endTime`).
  6. System updates `AvailabilitySlot` and `DateExclusion` tables in database.
  7. System returns HTTP 200 with refreshed schedule data.
- **Extensions / Alternative Flows:**
  - *5a. Invalid time interval:* Artisan inputs end time earlier than start time. System rejects submission with HTTP 400 and validation error message.

---

### Use Case UC-03: Process Simulated Mobile Money & Cash Settlement
- **Primary Actor:** Client (*Umukiriya*) / Artisan (*Umukozi w'umwuga*)
- **Preconditions:** Client has an active booking in `COMPLETED` state.
- **Trigger:** Client clicks "Pay Now" on the booking detail page.
- **Main Success Scenario:**
  1. System displays booking summary with agreed total in integer RWF (server-enforced from `booking.agreedPrice`).
  2. Client selects payment method: `MTN_MOMO`, `AIRTEL_MONEY`, or `CASH`.
  3. Client enters Rwandan phone number (MTN: 078/079, Airtel: 072/073).
  4. Client clicks "Pay Now (Simulated)".
  5. Backend validates carrier prefix, generates unique transaction reference (e.g. `MOMO-RW-XXXX`), records `Payment` with status `PAID`, and dispatches notification to artisan.
  6. Frontend displays printable receipt with timestamp and simulation labels.
- **Alternative Flow (Cash Handover):**
  - *2a. Cash selected:* Backend sets status `PENDING` (`CASH-PENDING-XXXX`). Once cash is physically handed over, the assigned artisan clicks "Confirm Cash Received" to transition status to `PAID`.
- **Alternative Flow (Simulated Failure):**
  - *3a. Simulated failure triggered:* User passes `simulateFailure: true` or phone ending in `000`. Backend marks payment as `FAILED` with descriptive error notice.

---

### Use Case UC-04: Submit Verified Review & Artisan Reply
- **Primary Actor:** Client (*Umukiriya*) and Artisan (*Umukozi w'umwuga*)
- **Preconditions:** Booking status is `COMPLETED`; client has not previously reviewed this booking.
- **Trigger:** Client navigates to a completed booking and clicks "Rate Experience".
- **Main Success Scenario:**
  1. Client selects star rating (1 to 5) and writes written evaluation (5–500 chars).
  2. Client submits review form.
  3. Backend verifies client ownership of booking, confirms booking status is `COMPLETED`, and verifies no prior review exists for this `bookingId`.
  4. Backend creates `Review` record and recomputes the artisan's `averageRating` and `totalReviews` in an atomic database transaction.
  5. Backend notifies artisan of new feedback.
  6. Artisan reviews feedback and submits 1 public response (`POST /api/reviews/:id/reply`).
  7. Public artisan profile renders verified review with artisan response.
- **Extensions / Alternative Flows:**
  - *3a. Booking not completed:* System rejects submission with HTTP 400.
  - *3b. Review already exists:* Unique constraint violation prevents duplicate review; returns HTTP 400.
  - *Admin Moderation:* If abusive, system administrator can hide the review (`PATCH /api/reviews/:id/hide`), which automatically recalculates `averageRating` excluding the hidden review.

---

### Use Case UC-06: In-App Booking Chat Messaging
- **Primary Actor:** Client (*Umukiriya*) or Artisan (*Umukozi w'umwuga*)
- **Preconditions:** Booking status is `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED`.
- **Trigger:** User clicks "Chat" on an active or completed booking.
- **Main Success Scenario:**
  1. System opens chat modal and loads chronological message thread (oldest first).
  2. Frontend polls for new messages every 5 seconds.
  3. User types message (1–1000 characters) and clicks Send.
  4. Backend enforces rate limiting (1 msg / 500ms), sanitizes text against XSS, stores message, and creates a single unread notification for the recipient.
  5. Recipient reads messages, which marks them as read and clears notification.
- **Extensions / Alternative Flows:**
  - *Booking is COMPLETED or CANCELLED:* Chat is rendered in read-only state.

---

### Use Case UC-05: Audit & Verify Artisan Credentials
- **Primary Actor:** System Administrator
- **Preconditions:** Administrator is logged in with `ADMIN` role.
- **Trigger:** Administrator accesses the "Artisan Verification Queue" on the Admin Panel.
- **Main Success Scenario:**
  1. System lists all artisans with `verificationStatus: PENDING`.
  2. Administrator selects an artisan (e.g. Eric Nshimyumuremyi, Welder).
  3. System renders artisan details, unmasked 16-digit Rwandan National ID, and uploaded RTB certificate document.
  4. Administrator reviews document validity against national standards.
  5. Administrator clicks "Approve Artisan" with optional notes ("Vetted with IPRC Level 3 Certificate").
  6. System updates `ArtisanProfile.verificationStatus` to `APPROVED`.
  7. System sends notification to artisan alerting them that their profile is now public.
  8. Artisan profile immediately becomes searchable in client marketplace.

---

## 5. External Interface Requirements

### 5.1 User Interfaces
- **Responsive Layout:** Dynamic responsive layout supporting mobile screens (375px+), tablets, and full desktops (1440px+).
- **Rwandan Design Aesthetic:** Styled with emerald jewel tones (`#0F5132`), warm gold/amber highlights (`#D97706`), clean white cards, and high-contrast typography using Google Font **Outfit**.
- **Dev-Only Demo Helpers:** Demo account auto-fill buttons are conditionally displayed only during local development (`import.meta.env.DEV === true`) and stripped from production builds.

### 5.2 Software Interfaces
- **Node.js runtime & Express:** REST API server operating on port 5000.
- **Prisma Client:** Object-Relational Mapping layer abstracting SQL queries and transactions.
- **Vite Dev Server:** Hot Module Replacement (HMR) frontend environment operating on port 5173.

---

## 6. Non-Functional Requirements (NFR)

### 6.1 Security Requirements (NFR-SEC)
- **NFR-SEC-01 (Password Encryption):** Passwords hashed via bcrypt with salt factor 10.
- **NFR-SEC-02 (Token Authentication):** Authenticated requests validated via Bearer JWT bearing user ID, role, and expiration.
- **NFR-SEC-03 (National ID Redaction):** National ID numbers are strictly excluded from public artisan endpoints and redacted in non-admin views.
- **NFR-SEC-04 (HTTP Security):** Application protected with Helmet security headers and CORS whitelisting.
- **NFR-SEC-05 (XSS Message Sanitization):** In-app chat messages are sanitized against Cross-Site Scripting (HTML escaping) prior to storage.

### 6.2 Concurrency & Transactional Integrity (NFR-TX)
- **NFR-TX-01 (ACID Concurrency):** Double booking prevention checks and inserts execute within an isolated transaction. Overlapping requests fail deterministically.
- **NFR-TX-02 (Referential Restrict):** `Payment` entity enforces `onDelete: Restrict` on `bookingId` to safeguard financial audit trails.
- **NFR-TX-03 (Atomic Rating Calculation):** Review submission, deletion, and moderation atomically recalculate artisan average rating and count within a database transaction.

### 6.3 Performance & Reliability (NFR-PERF)
- **NFR-PERF-01 (Query Latency):** Core indexing on `(categoryId, district, verificationStatus)` ensures search queries execute under 50ms on local SQLite.
- **NFR-PERF-02 (Asset Delivery):** Public artisan avatars and portfolio images are hosted locally in `/frontend/public/images/` to avoid external network bottlenecks.
- **NFR-PERF-03 (Anti-Spam Polling):** 5-second polling interval balances real-time feel with minimal server overhead; rate limiting prevents flood attacks.

### 6.4 Localization & Cultural Authenticity (NFR-LOC)
- **NFR-LOC-01 (Kigali Timezone):** Datetime values stored in UTC and rendered in Africa/Kigali (`CAT`, UTC+2).
- **NFR-LOC-02 (Imagery Representation):** All seeded artisan and client profiles depict authentic Black African individuals matching their respective professions.

---

## 7. Analysis & Design Traceability Matrix

| Requirement ID | Domain Component | Prisma Model / Schema Table | Associated Controller / Service | Verification Test Suite |
|---|---|---|---|---|
| **FR-AUTH-01..05** | Auth & Identity | `User` | `auth.controller.js` | `test_phase2.js` |
| **FR-ART-01..05** | Artisan Profiles | `ArtisanProfile`, `PortfolioImage`, `Certificate` | `artisan.controller.js` | `test_phase3.js` |
| **FR-SCH-01..03** | Trade Catalog | `Category`, `ArtisanProfile` | `category.controller.js`, `artisan.controller.js` | `test_phase3.js` |
| **FR-AVL-01..03** | Availability Scheduling | `AvailabilitySlot`, `DateExclusion` | `availability.controller.js` | `test_phase4.js` |
| **FR-BKG-01..04** | Booking Concurrency | `Booking` | `booking.controller.js` | `test_phase4.js` |
| **FR-MSG-01..04** | In-App Booking Chat | `Message`, `Notification` | `message.controller.js` | `test_phase5.js` |
| **FR-PAY-01..06** | Financial Settlements | `Payment`, `Booking` | `payment.controller.js` | `test_phase5.js` |
| **FR-REV-01..05** | Verified Reviews | `Review`, `ArtisanProfile` | `review.controller.js` | `test_phase5.js` |
| **FR-ADM-01..07** | Admin Panel & Moderation | `User`, `ArtisanProfile`, `Certificate`, `Category`, `Review` | `admin.controller.js`, `category.controller.js`, `review.controller.js` | `test_phase6.js` |

