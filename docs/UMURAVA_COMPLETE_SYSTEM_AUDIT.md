# UMURAVA — COMPLETE SYSTEM AUDIT FOR SOFTWARE TESTING & IEEE SRS

| Audit Metadata | Details |
| :--- | :--- |
| **System Audited** | **Umurava — Community Skilled Labor & Artisan Booking System** |
| **Academic Context** | Adventist University of Central Africa (AUCA), Kigali, Rwanda — Capstone / Software Modeling & Software Testing Project |
| **Audit Type** | Strict **READ-ONLY** Source Code, Schema, API, Frontend, Documentation, and Test Suite Inspection |
| **Repository Root** | `c:/Users/user/Desktop/UMURAVA` |
| **Audit Date** | 2026-11-03 |
| **Code Modification Status** | **NONE** — Zero source files, configuration files, migrations, packages, or SQLite records were modified |
| **Test Execution Status** | **NOT VERIFIED (Static Code Audit Only)** — Existing scripts mutate `backend/prisma/dev.db`; therefore no mutating runtime tests were executed |

---

## SECTION 1 — PROJECT OVERVIEW

### 1.1 Official Project Name and Purpose
- **Official Name:** **Umurava — Community Skilled Labor & Artisan Booking System** (derived from the Kinyarwanda word *Umurava*, meaning diligence, dedication, and craftsmanship; evidenced in `README.md`, `docs/SRS.md`, `backend/src/app.js`, and `backend/src/routes/index.js`).
- **Purpose:** Umurava is a full-stack web marketplace localized for Rwanda (Kigali and all 30 administrative districts across 5 provinces) that connects households, property managers, and small businesses (**Clients**) with verified local skilled tradespeople (**Artisans**) across vocational categories including electrical installation, plumbing, carpentry, house painting, metal welding, masonry, and tailoring.

### 1.2 Problems the System Solves
1. **Unverified Informal Trade Discovery:** Replaces word-of-mouth guesswork with an admin-vetted directory where artisans submit 16-digit Rwandan National IDs and vocational credentials (e.g., Rwanda TVET Board [RTB] / Workforce Development Authority [WDA] certificates) for manual administrator approval before appearing in public search results.
2. **Opaque Pricing and Scheduling Conflicts:** Provides upfront Rwandan Franc (`RWF`) starting rates (`HOURLY` or `FIXED`), structured weekly availability schedules, single-day exclusions, and atomic ACID database overlap checks to prevent double-booking.
3. **Privacy Exposure Prior to Commitment:** Masks artisan 16-digit National IDs everywhere except Admin queues and hides client/artisan telephone numbers in booking payloads until a booking reaches an active commitment state (`ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` — subject to one endpoint exception documented in Section 2.11 and Section 12.6).
4. **Fragmented Communication & Unaccountable Service Quality:** Centralizes job-scoped client-artisan chat, simulated Rwandan Mobile Money (`MTN_MOMO`, `AIRTEL_MONEY`) and two-step `CASH` payment tracking, and verified post-completion 1–5 star client reviews with atomic rating recalculation.

### 1.3 Intended Users and Stakeholders
- **Clients (`CLIENT` role):** Rwandan residents, tenants, homeowners, and businesses searching for vetted tradespeople, booking time slots, chatting with assigned artisans, executing simulated payments, and submitting post-job reviews.
- **Skilled Artisans (`ARTISAN` role):** Independent vocational tradespeople (electricians, plumbers, carpenters, painters, welders, masons, tailors) managing their trade profile, portfolio gallery, vocational certificates, weekly working hours, date exclusions, incoming job requests, chat messages, and cash payment confirmations.
- **Platform Administrators (`ADMIN` role):** Umurava trust-and-safety / operations staff responsible for approving or rejecting artisan profiles and vocational certificates, managing trade categories, moderating abusive reviews, monitoring platform KPIs, and activating/deactivating user accounts.
- **External / Academic Stakeholders:** AUCA faculty evaluators (Software Modeling & Software Testing lecturers), Rwanda TVET Board (RTB) / WDA (referenced as certificate-issuing bodies), and mobile money operators MTN Rwanda & Airtel Rwanda (modeled via localized carrier prefix rules and payment simulation).

### 1.4 Major System Objectives
1. Enforce **verified-only public discovery** (`verificationStatus === 'APPROVED'` and `user.isActive === true` and `user.deletedAt === null`).
2. Guarantee **collision-free scheduling** in `Africa/Kigali` time (`UTC+2`) using recurring weekly windows (`AvailabilitySlot`), date overrides (`DateExclusion`), and serializable/transactional time-range conflict detection.
3. Enforce a **strict 6-state booking lifecycle** (`PENDING` -> `ACCEPTED` / `DECLINED`, `ACCEPTED` -> `IN_PROGRESS`, `IN_PROGRESS` -> `COMPLETED`, plus role-governed `CANCELLED`) with audit reasons.
4. Provide **academic-safe financial simulation** in integer Rwandan Francs (`RWF`) with zero external gateway dependencies, deterministic failure triggers, and `onDelete: Restrict` ledger preservation.
5. Maintain **reputation integrity** by restricting reviews to `COMPLETED` bookings (maximum 1 review per booking) and recalculating `averageRating` and `totalReviews` inside Prisma transactions.

### 1.5 Complete Technology Stack and Versions

#### Backend (`backend/package.json`)
| Layer / Package | Declared Version | Role in System |
| :--- | :--- | :--- |
| **Node.js Runtime** | ES Modules (`"type": "module"`) (`>= 18.x` per `README.md`) | JavaScript server runtime |
| **`express`** | `^4.21.1` | HTTP server, routing, static `/uploads` serving, JSON/urlencoded body parsing |
| **`@prisma/client`** / **`prisma`** | `^5.22.0` | ORM query builder, transaction manager, schema migration & seeding CLI |
| **SQLite** | Prisma built-in SQLite engine (`file:./dev.db`) | Embedded relational database |
| **`bcryptjs`** | `^2.4.3` | Password hashing (10 salt rounds) and verification |
| **`jsonwebtoken`** | `^9.0.2` | Stateless JWT signing (`7d` default expiry) and Bearer verification |
| **`zod`** | `^3.23.8` | Request `body`, `query`, and `params` schema validation & coercion |
| **`multer`** | `^1.4.5-lts.1` | `multipart/form-data` disk uploads (`5 MB` max) for portfolios & certificates |
| **`helmet`** | `^8.3.0` | HTTP security headers (`crossOriginResourcePolicy: 'cross-origin'`) |
| **`cors`** | `^2.8.5` | Strict origin allowlist (`http://localhost:5173`, `http://127.0.0.1:5173`, `CLIENT_URL`) |
| **`express-rate-limit`** | `^8.7.3` | Brute-force protection on `/api/auth/register` and `/api/auth/login` |
| **`dotenv`** | `^16.4.5` | `.env` environment variable loading |
| **`nodemon`** | `^3.1.7` (devDependency) | Hot-reload development server runner |

#### Frontend (`frontend/package.json`)
| Layer / Package | Declared Version | Role in System |
| :--- | :--- | :--- |
| **`react`** / **`react-dom`** | `^18.3.1` | Component UI library (`StrictMode` root in `src/main.jsx`) |
| **`react-router-dom`** | `^6.28.0` | Client-side SPA routing and `<ProtectedRoute>` role guards |
| **`axios`** | `^1.7.7` | HTTP client with JWT request & envelope-unwrapping response interceptors |
| **`lucide-react`** | `^0.460.0` | Vector UI iconography |
| **`vite`** / **`@vitejs/plugin-react`** | `^5.4.11` / `^4.3.3` | Dev server (port `5173`), `/api` & `/uploads` proxy, production bundler |
| **`tailwindcss`** / **`postcss`** / **`autoprefixer`** | `^3.4.15` / `^8.4.49` / `^10.4.20` | Utility-first CSS styling (`Inter` body font, `Outfit` heading font) |

### 1.6 Frontend and Backend Architecture
- **Backend Architecture (Actual vs. Documented):**
  - *Documented Claim (`README.md`):* Claims a *"Controller-Service-Repository architectural pattern"*.
  - *Actual Codebase Reality:* Implements a **3-tier Express Layered MVC-API pattern (`Routes -> Middleware -> Controllers -> Prisma ORM` + `Utils`)**. There are **no** `src/services/` or `src/repositories/` directories. Business logic and Prisma queries (including `prisma.$transaction`) reside directly inside the 10 controllers in `backend/src/controllers/`, supported by pure helper modules in `backend/src/utils/` (`availability.js`, `phone.js`, `masking.js`, `date.js`, `bookingNumber.js`, `appError.js`, `response.js`).
  - *Standardized API Envelope:* Success responses use `sendSuccess(res, statusCode, message, data)` returning `{ success: true, message, data }` (`backend/src/utils/response.js`). Errors flow through `AppError` (`backend/src/utils/appError.js`) and `errorHandler` (`backend/src/middleware/error.middleware.js`) returning `{ success: false, message, error: { code, details } }`.
- **Frontend Architecture:**
  - Single-Page Application (SPA) mounted at `frontend/src/main.jsx` -> `App.jsx`.
  - Global authentication state is managed via React Context (`frontend/src/context/AuthContext.jsx`), persisting `umurava_token` and `umurava_user` in `localStorage` and re-validating the session on mount via `GET /api/auth/me`.
  - API calls are organized into 7 domain modules (`frontend/src/api/{auth,artisan,booking,category,payment,review,admin}.api.js`) built on a shared Axios instance (`frontend/src/api/client.js`).
  - **Architectural Defect Discovered:** `frontend/src/api/client.js` (line 36) unwraps `response => response.data`, so callers receive `{ success, message, data }` directly. While all 9 page components handle `res.success` properly, 3 modal components (`BookingChatModal.jsx`, `PaymentModal.jsx`, `ReviewModal.jsx`) and 1 handler in `ArtisanDashboardPage.jsx` (`handleConfirmCash`) erroneously check `res.data?.success` and `err.response?.data?.message`, causing post-response UI state updates in those modals to fail silently even though the backend database operations succeed.

### 1.7 Database Technology and ORM
- **Database Engine:** **SQLite 3** stored at `backend/prisma/dev.db` (configured via `DATABASE_URL="file:./dev.db"`).
- **ORM:** **Prisma ORM (`@prisma/client` v5.22.0)** initialized as a singleton in `backend/src/config/prisma.js`.
- **SQLite Portability Design:** Because SQLite does not support native database-level `ENUM` types or native `Decimal` types cleanly, all status/role enumerations are stored as `String` columns validated at the application layer via `backend/src/constants/enums.js` and Zod schemas, and all monetary amounts (`startingPrice`, `agreedPrice`, `amount`) are stored as whole integers (`Int`) representing Rwandan Francs (`RWF`).

### 1.8 Authentication and Authorization Mechanisms
- **Authentication (`backend/src/middleware/auth.middleware.js`):**
  - Stateless **JWT (`HS256`)** signed in `auth.controller.js` (`signToken`) with payload `{ sub: user.id, role: user.role }`, `JWT_SECRET`, and `JWT_EXPIRES_IN` (defaults to `'7d'`).
  - `authenticate` middleware extracts `Authorization: Bearer <token>`, verifies signature/expiry via `jwt.verify`, queries Prisma `user.findUnique({ where: { id: decoded.sub } })`, rejects missing/soft-deleted users (`!user || user.deletedAt`) with `401 USER_NOT_FOUND`, rejects deactivated accounts (`!user.isActive`) with `403 ACCOUNT_DISABLED`, and attaches `req.user` (`id`, `email`, `fullName`, `phone`, `role`, `isActive`, `artisanProfile`).
- **Authorization (`backend/src/middleware/role.middleware.js` + Controller Ownership Checks):**
  - Coarse-grained **RBAC** via `authorize(...allowedRoles)` returning `403 FORBIDDEN` when `req.user.role` is not in `allowedRoles`.
  - Fine-grained **Resource Ownership & State Guards** inside controllers (e.g., verifying `booking.clientId === req.user.id` or `booking.artisanProfile.userId === req.user.id` before reading bookings, posting chat messages, initiating payments, or replying to reviews).
  - Frontend route protection via `<ProtectedRoute allowedRoles={[...]}>` (`frontend/src/components/ProtectedRoute.jsx`).

### 1.9 Local Development Environment
- **Backend Server:** Runs on `http://localhost:5000` (`npm run dev` -> `nodemon src/server.js`; `npm start` -> `node src/server.js`). Requires `backend/.env` (template in `backend/.env.example`: `PORT=5000`, `NODE_ENV=development`, `DATABASE_URL="file:./dev.db"`, `JWT_SECRET`, `JWT_EXPIRES_IN="7d"`, `CLIENT_URL="http://localhost:5173"`).
- **Frontend Dev Server:** Runs on `http://localhost:5173` (`npm run dev` -> `vite`). `frontend/vite.config.js` proxies `/api` and `/uploads` to `http://localhost:5000` (`changeOrigin: true`), eliminating cross-origin issues during local development.
- **Database Seeding:** `npm run prisma:seed` executes `backend/prisma/seed.js`, populating 1 Admin, 3 Clients, 7 Categories, 7 Artisans (6 `APPROVED`, 1 `PENDING`), 12 Portfolio Images, 6 Certificates, recurring Availability Slots, 1 Date Exclusion, 6 Bookings across all statuses, 3 Payments, 2 Reviews, Messages, and Notifications—all sharing demo password `Password123!`.

### 1.10 Existing Project Documentation & Discrepancies Found
| File Path | Contents | Audit Accuracy Assessment |
| :--- | :--- | :--- |
| `README.md` | Setup guide, features, demo accounts | **Minor Drift:** Lists client emails as `aline.mutesi@umurava.rw` and `christian.habimana@umurava.rw`, whereas `seed.js` and `LoginPage.jsx` actually seed `aline.mutesi@gmail.com`, `christian.kwizera@gmail.com`, and `grace.ingabire@gmail.com`. Also claims a Controller-Service-Repository pattern when code uses Controller-Prisma directly. |
| `docs/SRS.md` | High-level 181-line SRS summary | **High-Level Only:** Uses coarse IDs (`FR-1.1`..`FR-7.4`), lacks acceptance criteria, omits validation bounds, omits error codes, and does not document partial UI gaps. |
| `docs/API_DOCUMENTATION.md` | Endpoint reference | **Incomplete:** Documents ~34 endpoints; omits `/`, `/api/health`, `/api/districts`, `/api/auth/me` (`PATCH`), `/api/auth/change-password`, `/api/auth/test/{client,artisan,admin}`, `DELETE /api/bookings/:id`, `PATCH /api/bookings/:id/messages/read`, `GET /api/payments`, `PATCH /api/notifications/read-all`, and `GET /api/admin/reviews`. |
| `docs/ER_DIAGRAM.md` | Mermaid ER diagram of 11 entities | **Accurate** to `prisma/schema.prisma`. |
| `docs/UML_DIAGRAMS.md` | Mermaid Use Case, Sequence, Activity, State, and Class diagrams | **Mostly Accurate** conceptual models matching booking/payment/review flows. |
| `docs/IMAGE_CREDITS.md` | Attribution for local portfolio seed assets | **Accurate** documentation of local `/uploads` assets. |

### 1.11 End-to-End Frontend-to-Backend Communication Flow
1. User interacts with a React page/component (`frontend/src/pages/*` or `frontend/src/components/*`).
2. Component calls an async function in `frontend/src/api/*.api.js`, which invokes `apiClient` (`frontend/src/api/client.js`, `baseURL: '/api'`).
3. `apiClient` request interceptor reads `localStorage.getItem('umurava_token')` and injects `Authorization: Bearer <jwt>`.
4. Vite dev proxy forwards `/api/*` (and `<img src="/uploads/...">` asset requests) to Express on `http://localhost:5000`.
5. Express applies `helmet`, `cors`, body parsers (`10mb` JSON limit), route-specific `authRateLimiter` (auth endpoints), `authenticate`, `authorize(...)`, `multer` (`handleUploadError`), and `validateRequest(zodSchema)` (which replaces `req[source]` with coerced/trimmed Zod output).
6. Controller executes business rules and Prisma queries/transactions against `backend/prisma/dev.db` and returns `{ success: true, message, data }` via `sendSuccess`.
7. `apiClient` response interceptor unwraps `response.data` (or, on `401` outside `/auth/login`, clears `localStorage` and redirects `window.location.href = '/login?expired=1'`).

---

## SECTION 2 — COMPLETE FUNCTIONALITY AUDIT

### Module 1: User Registration and Login
- **Feature Name:** Client/Artisan Account Registration & Credential Authentication
- **Purpose:** Register new `CLIENT` or `ARTISAN` accounts with Rwandan phone normalization and authenticate existing users via email/password to issue JWT sessions.
- **Authorized User Roles:** Public (Unauthenticated). *Note:* Self-registration as `ADMIN` is explicitly blocked by Zod (`z.enum(['CLIENT', 'ARTISAN'])`).
- **Exact Implemented Behavior:**
  - `register` (`auth.controller.js`): Lowercases email, normalizes phone to 13-character E.164 format (`+2507XXXXXXXX`) via `normalizeRwandaPhone`, checks uniqueness of `email` and `phone`, verifies `categoryId` exists and `isActive === true` when `role === 'ARTISAN'`, hashes password with `bcryptjs.hash(password, 10)`, and runs a `prisma.$transaction` creating the `User`, optional `ArtisanProfile` (`verificationStatus: 'PENDING'`), and a welcome `Notification`. Returns `201` with masked user profile and signed JWT.
  - `login` (`auth.controller.js`): Looks up user by lowercased email (including `artisanProfile.category`), rejects missing or `deletedAt !== null` users with generic `401 INVALID_CREDENTIALS`, rejects `isActive === false` with `403 ACCOUNT_DISABLED`, verifies password via `bcrypt.compare`, and returns `200` with user object (National ID masked) and JWT.
  - `LoginPage.jsx` also includes 4 developer quick-fill demo credential buttons (Admin, Client Aline, Electrician Jean-Claude, Plumber Patrick) and displays a session-expired banner when `?expired=1` is present.
- **Validation Rules (`auth.validator.js`):**
  - `fullName`: trimmed string, `2..100` chars.
  - `email`: trimmed, lowercased valid email.
  - `phone`: valid Rwandan mobile (`072`, `073`, `078`, `079` prefixes; accepts `07XXXXXXXX`, `+2507XXXXXXXX`, or `2507XXXXXXXX`).
  - `password`: `8..72` chars, minimum 1 uppercase (`[A-Z]`), 1 lowercase (`[a-z]`), and 1 digit (`[0-9]`).
  - Conditional `.superRefine` when `role === 'ARTISAN'`: requires `categoryId` (UUID), `district` (one of 30 official districts in `ALL_RWANDA_DISTRICTS`), `sector` (`>= 2` chars), `startingPrice` (integer `1,000..10,000,000` RWF), and optional `nationalIdNumber` (`^\d{16}$` if provided), `yearsOfExperience` (`0..60`), `priceType` (`HOURLY` | `FIXED`), `bio` (`<= 1000` chars).
- **Business Rules:** Public `ADMIN` creation is impossible via API; new artisans start `PENDING` and hidden from public search; emails and normalized phones are globally unique.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 INVALID_CATEGORY` (missing/inactive category), `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `409 EMAIL_TAKEN` / `PHONE_TAKEN`, `429 RATE_LIMIT_EXCEEDED` (max 50 requests / 15 min per IP in dev/prod; 1000 in `test`).
- **Frontend Pages/Components:** `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/api/auth.api.js`.
- **Backend Routes/Controllers:** `POST /api/auth/register`, `POST /api/auth/login` (`backend/src/routes/auth.routes.js` -> `backend/src/controllers/auth.controller.js`).
- **Related Database Models:** `User`, `ArtisanProfile`, `Category`, `Notification`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/auth.controller.js` (`register` lines 25–140, `login` lines 146–205); `backend/src/validators/auth.validator.js` (lines 1–103); `frontend/src/pages/RegisterPage.jsx` (lines 1–426); `frontend/src/pages/LoginPage.jsx` (lines 1–215).

---

### Module 2: Authentication and Role-Based Authorization
- **Feature Name:** JWT Session Verification, RBAC Guards, & Diagnostic Role Endpoints
- **Purpose:** Protect authenticated API endpoints and SPA routes, enforce `CLIENT` / `ARTISAN` / `ADMIN` role separation, and immediately block deactivated or soft-deleted users.
- **Authorized User Roles:** `CLIENT`, `ARTISAN`, `ADMIN` (per route policy).
- **Exact Implemented Behavior:**
  - `authenticate` (`auth.middleware.js`) validates Bearer JWTs on every request and re-queries SQLite so deactivated (`isActive: false`) or soft-deleted (`deletedAt !== null`) accounts lose access immediately even with an unexpired token.
  - `authorize(...allowedRoles)` (`role.middleware.js`) enforces role membership and returns `403 FORBIDDEN`.
  - Three explicit RBAC verification endpoints (`/api/auth/test/client`, `/api/auth/test/artisan`, `/api/auth/test/admin`) exist in `auth.routes.js` for automated authorization testing.
  - On the frontend, `ProtectedRoute.jsx` redirects unauthenticated users to `/login` (preserving `state.from`) and renders an **"Access Restricted"** card when `user.role` is not in `allowedRoles`.
- **Validation Rules:** `Authorization` header must start with `'Bearer '` and contain a valid signed JWT (`JWT_SECRET`).
- **Business Rules:** Role is immutable via self-service endpoints; deactivated users receive `403 ACCOUNT_DISABLED` across both login and authenticated requests.
- **Error Handling:** `401 UNAUTHORIZED` (missing header), `401 INVALID_TOKEN`, `401 TOKEN_EXPIRED`, `401 USER_NOT_FOUND`, `403 ACCOUNT_DISABLED`, `403 FORBIDDEN`.
- **Frontend Pages/Components:** `frontend/src/components/ProtectedRoute.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/api/client.js`, `frontend/src/App.jsx`.
- **Backend Routes/Controllers:** `GET /api/auth/me`, `GET /api/auth/test/client`, `GET /api/auth/test/artisan`, `GET /api/auth/test/admin` (`auth.routes.js`), `auth.middleware.js`, `role.middleware.js`.
- **Related Database Models:** `User`, `ArtisanProfile`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/middleware/auth.middleware.js` (lines 10–79); `backend/src/middleware/role.middleware.js` (lines 8–30); `backend/src/routes/auth.routes.js` (lines 56–93); `frontend/src/components/ProtectedRoute.jsx` (lines 8–55).

---

### Module 3: User Profile Management
- **Feature Name:** Current User Profile Retrieval, Profile Update, & Password Change
- **Purpose:** Allow authenticated users to inspect their session profile, update personal contact details (`fullName`, `phone`, `avatarUrl`), and rotate their password.
- **Authorized User Roles:** Any authenticated user (`CLIENT`, `ARTISAN`, `ADMIN`).
- **Exact Implemented Behavior:**
  - **Backend:**
    - `getMe` (`GET /api/auth/me`): Fetches full user + `artisanProfile` (category, portfolioImages, certificates, availabilitySlots) and masks `nationalIdNumber`.
    - `updateMe` (`PATCH /api/auth/me`): Updates `fullName`, normalized `phone` (checking uniqueness against other users), and `avatarUrl` (`string.url()` or `null`).
    - `changePassword` (`POST /api/auth/change-password`): Verifies `currentPassword` via `bcrypt.compare`, rejects identical `newPassword === currentPassword`, and hashes/saves `newPassword`.
  - **Frontend Gap:**
    - `AuthContext.jsx` calls `GET /api/auth/me` on startup.
    - `ArtisanDashboardPage.jsx` (Tab 4: Profile Settings, line 279) calls `PATCH /api/auth/me` (`updateMe`) alongside `PATCH /api/artisans/me` so **Artisans** can edit `fullName` and `phone`.
    - **However**, `ClientDashboardPage.jsx` and `AdminDashboardPage.jsx` have **no profile-edit form**, **no user role has a Change Password UI** (`changePassword` is exported in `frontend/src/api/auth.api.js` line 29 but never imported anywhere), and **no avatar file upload route exists** (`Avatar.jsx` intentionally renders initials avatars only).
- **Validation Rules (`auth.validator.js`):**
  - `updateProfileSchema`: requires at least one of `fullName` (`2..100` chars), `phone` (valid Rwandan mobile), or `avatarUrl` (valid URL or `null`).
  - `changePasswordSchema`: `currentPassword` (non-empty), `newPassword` (`8..72` chars, upper+lower+digit, `!== currentPassword`).
- **Business Rules:** `email` and `role` cannot be modified through `PATCH /api/auth/me`; phone uniqueness is enforced across all users (`id: { not: req.user.id }`).
- **Error Handling:** `400 VALIDATION_ERROR`, `401 INCORRECT_PASSWORD`, `404 USER_NOT_FOUND`, `409 PHONE_TAKEN`.
- **Frontend Pages/Components:** `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/ArtisanDashboardPage.jsx` (partial: name/phone only), `frontend/src/components/Avatar.jsx`.
- **Backend Routes/Controllers:** `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/change-password` (`auth.controller.js`).
- **Related Database Models:** `User`, `ArtisanProfile`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Backend 100% implemented; Frontend lacks Client/Admin profile edit UI, lacks Change Password UI for all roles, and lacks avatar file upload).
- **Evidence from Source Files:** `backend/src/controllers/auth.controller.js` (`getMe` lines 211–245, `updateMe` lines 251–299, `changePassword` lines 305–343); `frontend/src/api/auth.api.js` (lines 19–31); `frontend/src/pages/ClientDashboardPage.jsx` (no profile/password tab).

---

### Module 4: Artisan Registration and Profile Management
- **Feature Name:** Artisan Trade Profile Retrieval & Self-Service Editing
- **Purpose:** Enable tradespeople to configure their trade category, location (district/sector/address), pricing (`HOURLY`/`FIXED` in `RWF`), experience, biography, and 16-digit National ID.
- **Authorized User Roles:** `ARTISAN` only (`authorize(ROLES.ARTISAN)`).
- **Exact Implemented Behavior:**
  - Initial profile is created atomically during `POST /api/auth/register` when `role === 'ARTISAN'`.
  - `getMyArtisanProfile` (`GET /api/artisans/me`) returns the artisan's complete profile including `user`, `category`, `portfolioImages`, `certificates`, `availabilitySlots`, and `dateExclusions`, with `nationalIdNumber` masked (`1199********0123`) via `maskArtisanProfile`.
  - `updateMyArtisanProfile` (`PATCH /api/artisans/me`) validates `categoryId` (if changed, must exist and have `isActive: true`) and updates `bio`, `yearsOfExperience`, `district`, `sector`, `address`, `priceType`, `startingPrice`, and `nationalIdNumber`.
  - **Re-verification Trigger:** If a `REJECTED` artisan updates `nationalIdNumber`, `categoryId`, or `bio`, `artisan.controller.js` (lines 323–326) automatically resets `verificationStatus` from `'REJECTED'` back to `'PENDING'` so an admin can re-audit the profile.
- **Validation Rules (`artisan.validator.js` -> `updateArtisanProfileSchema`):**
  - `categoryId` (UUID), `bio` (`10..1000` chars), `yearsOfExperience` (int `0..60`), `district` (enum of 30 Rwandan districts), `sector` (`2..100` chars), `address` (`<= 200` chars or `null`), `priceType` (`HOURLY` | `FIXED`), `startingPrice` (int `1,000..10,000,000` RWF), `nationalIdNumber` (`^\d{16}$`).
- **Business Rules:** Updating an already `APPROVED` profile does *not* revoke approval, whereas updating key identity/trade fields on a `REJECTED` profile queues it back to `PENDING`. Note: On the frontend (`ArtisanDashboardPage.jsx` line 1255), because `GET /api/artisans/me` returns masked `nationalIdNumber` (`1199********0123`), `ArtisanDashboardPage.jsx` (lines 286–290) only sends `nationalIdNumber` in `PATCH /api/artisans/me` when the input does not contain `'*'`.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 INVALID_CATEGORY`, `403 FORBIDDEN`, `404 PROFILE_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/ArtisanDashboardPage.jsx` (Tab 4: Profile Settings, lines 1138–1294).
- **Backend Routes/Controllers:** `GET /api/artisans/me`, `PATCH /api/artisans/me` (`artisan.routes.js` -> `artisan.controller.js`).
- **Related Database Models:** `ArtisanProfile`, `User`, `Category`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/artisan.controller.js` (`getMyArtisanProfile` lines 253–290, `updateMyArtisanProfile` lines 296–358); `backend/src/validators/artisan.validator.js` (lines 11–44); `frontend/src/pages/ArtisanDashboardPage.jsx` (lines 274–308, 1138–1294).

---

### Module 5: Artisan Verification and Credential Approval
- **Feature Name:** Admin Artisan Identity Vetting & Vocational Certificate Approval Workflow
- **Purpose:** Ensure only trustworthy, credential-reviewed artisans appear in public client search and carry verified credential badges.
- **Authorized User Roles:** `ADMIN` only (`authorize(ROLES.ADMIN)`).
- **Exact Implemented Behavior:**
  - `getArtisansQueue` (`GET /api/admin/artisans`): Returns paginated artisans filterable by `status` (`PENDING` | `APPROVED` | `REJECTED`), `categoryId`, `district`, and `search`. **Crucially**, `admin.controller.js` returns **unmasked** 16-digit `nationalIdNumber` values (`maskNationalId` is intentionally NOT called here) along with `certificates` and `portfolioImages` so admins can inspect credentials.
  - `verifyArtisan` (`PATCH /api/admin/artisans/:id/verify`): Runs a `prisma.$transaction` updating `ArtisanProfile.verificationStatus` (`APPROVED` or `REJECTED`) and `verificationNotes`, and inserts an `ACCOUNT_VERIFICATION` `Notification` for the artisan (`linkUrl: '/artisan/dashboard'`).
  - `verifyCertificate` (`PATCH /api/admin/certificates/:id/verify`): Runs a `prisma.$transaction` updating `Certificate.verificationStatus` (`APPROVED` or `REJECTED`) and `rejectionReason`, and inserts an `ACCOUNT_VERIFICATION` `Notification` for the artisan.
  - **UI Defect Discovered (`AdminDashboardPage.jsx`):** In the Admin Verification Queue card (`AdminDashboardPage.jsx` line 836 and line 873), the JSX reads `artisan.yearsExperience`, `artisan.hourlyRate`, `artisan.pricingType`, and `cert.yearIssued`, whereas the backend Prisma model returns `yearsOfExperience`, `startingPrice`, `priceType`, and `issueYear`. Consequently, experience, rate, price type, and certificate issue year render blank/`undefined` in the Admin Queue cards (though Approve/Reject modals and API mutations work properly).
- **Validation Rules (`admin.validator.js`):**
  - `verifyArtisanSchema`: `status` in `['APPROVED', 'REJECTED']`; `notes` optional (`<= 500` chars), **mandatory (`>= 5` chars) when `status === 'REJECTED'`**.
  - `verifyCertificateSchema`: `status` in `['APPROVED', 'REJECTED']`; `rejectionReason` optional (`<= 500` chars), **mandatory (`>= 5` chars) when `status === 'REJECTED'`**.
- **Business Rules:** Public `GET /api/artisans` and `GET /api/artisans/:id` strictly require `verificationStatus === 'APPROVED'`; public `GET /api/artisans/:id` only exposes certificates where `verificationStatus === 'APPROVED'`. Status cannot be set back to `'PENDING'` via admin verify endpoints.
- **Error Handling:** `400 VALIDATION_ERROR` (e.g., rejecting without a 5+ char reason or passing `'PENDING'`), `403 FORBIDDEN`, `404 ARTISAN_NOT_FOUND` / `CERTIFICATE_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/pages/AdminDashboardPage.jsx` (Tab 2: Artisan Verification Queue, lines 758–940; Modals lines 1380–1503).
- **Backend Routes/Controllers:** `GET /api/admin/artisans`, `PATCH /api/admin/artisans/:id/verify`, `PATCH /api/admin/certificates/:id/verify` (`admin.routes.js` -> `admin.controller.js`).
- **Related Database Models:** `ArtisanProfile`, `Certificate`, `Notification`, `User`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Backend 100% implemented; Admin Queue UI works functionally for Approve/Reject & National ID viewing but renders 4 metadata fields blank due to property name mismatch in `AdminDashboardPage.jsx` lines 836 & 873).
- **Evidence from Source Files:** `backend/src/controllers/admin.controller.js` (`getArtisansQueue` lines 102–173, `verifyArtisan` lines 179–238, `verifyCertificate` lines 244–307); `backend/src/validators/admin.validator.js` (lines 7–47); `frontend/src/pages/AdminDashboardPage.jsx` (lines 836, 873, 1380–1503).

---

### Module 6: Service Category Management
- **Feature Name:** Trade Category Directory & Admin CRUD / Soft-Deactivation
- **Purpose:** Organize artisans and bookings into standardized vocational trade categories (Electrical, Plumbing, Carpentry, Painting, Welding, Masonry, Tailoring, etc.).
- **Authorized User Roles:** Public (`GET /api/categories`); `ADMIN` (`POST`, `PATCH`, `DELETE`).
- **Exact Implemented Behavior:**
  - `getCategories` (`GET /api/categories`): Returns active categories (`isActive: true`) sorted alphabetically with `_count.artisanProfiles` counting **only** `APPROVED` + `user.isActive: true` + `user.deletedAt: null` artisans.
  - `createCategory` (`POST /api/categories`): Auto-generates URL-safe `slug` from `name` if omitted, checks uniqueness of `name` and `slug`, creates active category.
  - `updateCategory` (`PATCH /api/categories/:id`): Updates `name`, `slug`, `description`, `icon`, and/or `isActive` after uniqueness checks.
  - `deleteCategory` (`DELETE /api/categories/:id`): Checks `_count.artisanProfiles`; if `> 0`, **soft-deactivates** (`isActive: false`) to preserve relational foreign keys; if `0` artisans are linked, permanently deletes the unused category row (`prisma.category.delete`).
  - **Middleware Wiring Defect Discovered:** `category.controller.js` (line 25) checks `const showAll = includeInactive === 'true' && req.user?.role === 'ADMIN'`, and `AdminDashboardPage.jsx` (line 177) calls `getCategories({ includeInactive: true })`. **However**, `category.routes.js` (line 17) mounts `router.get('/', getCategories)` *without* `authenticate` (or optional JWT parsing), so `req.user` is **always `undefined`**! Consequently, deactivated categories vanish from the Admin Categories tab and cannot be reactivated via UI.
- **Validation Rules (`category.validator.js`):**
  - `name`: `2..80` chars; `slug`: `2..80` chars matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`; `description`: `<= 500` chars; `icon`: `<= 50` chars; `isActive`: boolean.
- **Business Rules:** Soft-deactivation only (`DELETE` sets `isActive = false`); artisans cannot register into or switch to an inactive category.
- **Error Handling:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 CATEGORY_NOT_FOUND`, `409 CATEGORY_EXISTS`.
- **Frontend Pages/Components:** `frontend/src/pages/LandingPage.jsx`, `frontend/src/pages/ArtisanSearchPage.jsx`, `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/AdminDashboardPage.jsx` (Tab 4: Categories, lines 1044–1128 & Modal lines 1505–1624).
- **Backend Routes/Controllers:** `GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id` (`category.routes.js` -> `category.controller.js`).
- **Related Database Models:** `Category`, `ArtisanProfile`, `Booking`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Public listing, create, edit, and soft-deactivate work; Admin `includeInactive=true` query fails to return deactivated categories because `GET /api/categories` lacks optional JWT middleware).
- **Evidence from Source Files:** `backend/src/routes/category.routes.js` (line 17); `backend/src/controllers/category.controller.js` (lines 20–167); `frontend/src/pages/AdminDashboardPage.jsx` (lines 177, 1044–1128).

---

### Module 7: Artisan Search and Filtering
- **Feature Name:** Public Verified Artisan Discovery, Multi-Criteria Filtering, Sorting, & Detail View
- **Purpose:** Allow clients and visitors to search, filter, sort, and inspect verified artisans across Rwanda's 30 districts.
- **Authorized User Roles:** Public (Unauthenticated or any role).
- **Exact Implemented Behavior:**
  - `getArtisans` (`GET /api/artisans`): Filters exclusively for `verificationStatus: 'APPROVED'` AND `user: { isActive: true, deletedAt: null }`. Supports combinable query parameters:
    - `search`: case-insensitive substring match (`SQLite` note: Prisma `contains` in SQLite is case-insensitive for ASCII) across `user.fullName`, `bio`, `sector`, and `category.name`.
    - `category`: matches either `category.slug` or `categoryId` (UUID).
    - `district`: exact match against the 30 Rwandan districts.
    - `minPrice` / `maxPrice`: bounds on `startingPrice` (`gte` / `lte`).
    - `minRating`: minimum `averageRating` (`gte`).
    - `priceType`: `HOURLY` or `FIXED`.
    - `sortBy`: `'rating'` (default: `averageRating desc, totalReviews desc`), `'price_asc'`, `'price_desc'`, `'experience'` (`yearsOfExperience desc`), `'newest'` (`createdAt desc`).
    - `page` (default `1`), `limit` (default `12`, max `50`).
  - `getArtisanById` (`GET /api/artisans/:id`): Returns full public artisan profile including `APPROVED` certificates, `portfolioImages` (up to 10), active `availabilitySlots`, and the 10 most recent visible (`isHidden: false`) reviews. Masks `nationalIdNumber` and omits artisan's phone/email (`user` select only includes `id`, `fullName`, `avatarUrl`, `createdAt`) to prevent off-platform bypass prior to booking acceptance!
- **Validation Rules (`artisan.validator.js` -> `artisanFilterSchema`):** Coerces numeric `minPrice` (`>= 0`), `maxPrice` (`>= 0`), `minRating` (`0..5`), `page` (`>= 1`), `limit` (`1..50`).
- **Business Rules:** Pending, rejected, deactivated, or soft-deleted artisans return `404 ARTISAN_NOT_FOUND` on `GET /api/artisans/:id` and never appear in `GET /api/artisans`. Counterpart phone numbers are NOT exposed on public profiles.
- **Error Handling:** `400 VALIDATION_ERROR`, `404 ARTISAN_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/pages/LandingPage.jsx` (hero search bar), `frontend/src/pages/ArtisanSearchPage.jsx`, `frontend/src/pages/ArtisanDetailPage.jsx`, `frontend/src/api/artisan.api.js`.
- **Backend Routes/Controllers:** `GET /api/artisans`, `GET /api/artisans/:id`, `GET /api/districts` (`artisan.routes.js`, `routes/index.js`, `artisan.controller.js`).
- **Related Database Models:** `ArtisanProfile`, `User`, `Category`, `PortfolioImage`, `Certificate`, `AvailabilitySlot`, `Review`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/artisan.controller.js` (`getArtisans` lines 40–164, `getArtisanById` lines 170–247); `frontend/src/pages/ArtisanSearchPage.jsx` (lines 1–393); `frontend/src/pages/ArtisanDetailPage.jsx` (lines 1–415).

---

### Module 8: Artisan Availability Management
- **Feature Name:** Weekly Working Schedule, Single-Date Exclusions, & Free-Slot Computation Engine
- **Purpose:** Allow artisans to define recurring weekly working hours and holiday/personal date exclusions, and compute real-time bookable time slots for clients.
- **Authorized User Roles:** `ARTISAN` for management (`/api/artisans/me/availability*`); Public for querying bookable slots (`GET /api/artisans/:id/availability?date=YYYY-MM-DD`).
- **Exact Implemented Behavior:**
  - `getMyAvailability` (`GET /api/artisans/me/availability`): Returns recurring `availabilitySlots` ordered by `dayOfWeek, startTime` and upcoming `dateExclusions` (`date >= todayUTC`).
  - `updateWeeklySlots` (`PUT /api/artisans/me/availability/slots`): Validates that no two slots on the same `dayOfWeek` overlap (`timesOverlap`), then atomically deletes existing recurring slots (`specificDate: null`) and inserts the new weekly schedule inside `prisma.$transaction`.
  - `createDateExclusion` (`POST /api/artisans/me/availability/exclusions`): Rejects past dates (in `Africa/Kigali` `UTC+2` via `getKigaliTodayStr`), rejects dates that already have `ACCEPTED` or `IN_PROGRESS` bookings (`409 ACTIVE_BOOKINGS_EXIST`), and creates a `DateExclusion` record at `YYYY-MM-DDT00:00:00.000Z`.
  - `deleteDateExclusion` (`DELETE /api/artisans/me/availability/exclusions/:id`): Verifies ownership and deletes the exclusion.
  - `getArtisanAvailability` (`GET /api/artisans/:id/availability?date=YYYY-MM-DD`): Checks if `date` is excluded (`DateExclusion`); otherwise loads recurring slots for `dayOfWeek` (`0..6`) and active bookings (`PENDING`, `ACCEPTED`, `IN_PROGRESS`) for that date, subtracts booked intervals via `computeFreeWindows`, and slices remaining windows into 60-minute increments via `generateBookableSlots` (filtering out past hours if `date === today` in Kigali time).
  - *Unused Schema Field Note:* `AvailabilitySlot.specificDate` exists in `schema.prisma` (line 138) but is never written by any controller or UI (`DateExclusion` handles single-day overrides instead).
- **Validation Rules (`booking.validator.js`):**
  - `startTime` / `endTime`: `^([01]\d|2[0-3]):([0-5]\d)$`, `endTime > startTime`, minimum 30-minute slot (`endMinutes - startMinutes >= 30`), max 21 slots per weekly schedule.
  - `date`: `^\d{4}-\d{2}-\d{2}$` valid calendar date.
- **Business Rules:** Artisans cannot block off dates where they already committed to `ACCEPTED` or `IN_PROGRESS` jobs; `PENDING`, `ACCEPTED`, and `IN_PROGRESS` bookings all block public availability windows to prevent race-condition double requests.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 OVERLAPPING_SLOTS`, `400 PAST_DATE`, `404 ARTISAN_NOT_FOUND` / `EXCLUSION_NOT_FOUND`, `409 EXCLUSION_EXISTS`, `409 ACTIVE_BOOKINGS_EXIST`.
- **Frontend Pages/Components:** `frontend/src/pages/ArtisanDashboardPage.jsx` (Tab 3: Availability & Schedule, lines 971–1136), `frontend/src/pages/BookingPage.jsx` (live slot picker, lines 74–96, 224–275).
- **Backend Routes/Controllers:** `GET /api/artisans/:id/availability`, `GET /api/artisans/me/availability`, `PUT /api/artisans/me/availability/slots`, `POST /api/artisans/me/availability/exclusions`, `DELETE /api/artisans/me/availability/exclusions/:id` (`availability.controller.js`, `utils/availability.js`, `utils/date.js`).
- **Related Database Models:** `AvailabilitySlot`, `DateExclusion`, `Booking`, `ArtisanProfile`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/availability.controller.js` (lines 1–278); `backend/src/utils/availability.js` (lines 1–134); `backend/src/utils/date.js` (lines 1–75).

---

### Module 9: Booking Creation and Lifecycle
- **Feature Name:** Service Booking Request Creation & 6-State Workflow Machine
- **Purpose:** Manage the end-to-end lifecycle of a skilled trade job from client booking request to artisan acceptance, job execution, and completion.
- **Authorized User Roles:**
  - `POST /api/bookings`: `CLIENT` only.
  - `GET /api/bookings`, `GET /api/bookings/:id`: `CLIENT` (own), `ARTISAN` (own), `ADMIN` (all).
  - `PATCH /api/bookings/:id/status`: `CLIENT`, `ARTISAN`, `ADMIN` (strictly matrix-restricted per transition).
- **Exact Implemented Behavior:**
  - **Creation (`createBooking`):**
    1. Rejects past dates or same-day past start times in `Africa/Kigali` (`UTC+2`).
    2. Verifies artisan exists, `verificationStatus === 'APPROVED'`, `user.isActive === true`, `user.deletedAt === null`, and prevents self-booking (`artisan.userId === req.user.id`).
    3. Verifies artisan is not on a `DateExclusion` for `scheduledDate` and that `[startTime, endTime]` falls completely inside at least one active recurring `AvailabilitySlot` (`startMin >= slotStart && endMin <= slotEnd`).
    4. Computes `durationHours = (endMin - startMin) / 60` and `agreedPrice`:
       - If `artisan.priceType === 'HOURLY'`: `Math.round(artisan.startingPrice * durationHours)`.
       - If `artisan.priceType === 'FIXED'`: `artisan.startingPrice`.
    5. Inside `prisma.$transaction`: checks overlapping bookings (`PENDING`, `ACCEPTED`, `IN_PROGRESS`, `deletedAt: null`), generates unique `bookingNumber` (`UMR-YYYY-XXXXXXX` via `bookingNumber.js`), creates `Booking` (`status: 'PENDING'`), creates initial `Payment` record (`amount: agreedPrice`, `status: 'UNPAID'`, `simulated: true`), and creates a `BOOKING_UPDATE` `Notification` for the artisan.
  - **Lifecycle State Transitions (`updateBookingStatus`):**
    - `PENDING -> ACCEPTED`: **ARTISAN** only (re-verifies inside transaction that no other `ACCEPTED` or `IN_PROGRESS` booking now overlaps!).
    - `PENDING -> DECLINED`: **ARTISAN** only (requires `reason` >= 3 chars, stored in `declinedReason`).
    - `ACCEPTED -> IN_PROGRESS`: **ARTISAN** only.
    - `IN_PROGRESS -> COMPLETED`: **ARTISAN** only.
    - `PENDING -> CANCELLED`: **CLIENT** or **ADMIN** (requires `reason` >= 3 chars, stored in `cancellationReason`).
    - `ACCEPTED -> CANCELLED`: **CLIENT**, **ARTISAN**, or **ADMIN** (requires `reason` >= 3 chars).
    - `IN_PROGRESS -> CANCELLED`: **ADMIN** only (dispute override; neither Client nor Artisan can cancel once work has started).
    - Terminal states (`COMPLETED`, `DECLINED`, `CANCELLED`): **No further status transitions allowed** (`400 TERMINAL_BOOKING_STATUS`).
  - **Phone Privacy Masking (`sanitizeBookingPhones`):** Counterpart phone numbers in `GET /api/bookings` and `GET /api/bookings/:id` are set to `null` (with `phoneHidden: true`) unless `booking.status` is `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` (or caller is `ADMIN`).
- **Validation Rules (`booking.validator.js`):**
  - `artisanProfileId` (UUID), `scheduledDate` (`YYYY-MM-DD`), `startTime`/`endTime` (`HH:mm`, duration `30 min .. 12 hours`), `serviceDescription` (`10..1000` chars), `jobAddress` (`5..255` chars), `district` (30 Rwandan districts), `sector` (`<= 100` chars optional).
  - Note: `BookingPage.jsx` (lines 18–21) only lists 12 districts in its frontend `<select>` dropdown instead of fetching all 30 from `/api/districts`, though backend accepts all 30.
- **Business Rules:** Clients cannot manipulate `agreedPrice` (computed server-side from artisan profile); every booking automatically initializes a 1-to-1 `UNPAID` `Payment` row.
- **Error Handling:** `400 PAST_BOOKING_DATE` / `PAST_BOOKING_TIME` / `SELF_BOOKING_FORBIDDEN` / `DATE_EXCLUDED` / `OUTSIDE_WORKING_HOURS` / `INVALID_STATUS_TRANSITION` / `TERMINAL_BOOKING_STATUS`, `403 FORBIDDEN`, `404 ARTISAN_NOT_FOUND` / `BOOKING_NOT_FOUND`, `409 BOOKING_TIME_CONFLICT`.
- **Frontend Pages/Components:** `frontend/src/pages/BookingPage.jsx`, `frontend/src/pages/ClientDashboardPage.jsx`, `frontend/src/pages/ArtisanDashboardPage.jsx`.
- **Backend Routes/Controllers:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/status` (`booking.routes.js` -> `booking.controller.js`).
- **Related Database Models:** `Booking`, `Payment`, `ArtisanProfile`, `AvailabilitySlot`, `DateExclusion`, `Notification`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/booking.controller.js` (`createBooking` lines 52–212, `updateBookingStatus` lines 339–502, `sanitizeBookingPhones` lines 25–47); `frontend/src/pages/BookingPage.jsx` (lines 1–397).

---

### Module 10: Booking Cancellation and Conflict Prevention
- **Feature Name:** Time-Overlap Collision Prevention, Role-Governed Cancellation, & Soft-Deletion
- **Purpose:** Prevent double-booking of artisans and preserve historical/financial integrity when bookings are cancelled or removed.
- **Authorized User Roles:** `CLIENT`, `ARTISAN`, `ADMIN` (role-dependent rules).
- **Exact Implemented Behavior:**
  - **Conflict Prevention (`timesOverlap` in `utils/availability.js`):** Two time intervals `[startA, endA]` and `[startB, endB]` overlap iff `toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB)`. Adjacent back-to-back bookings (e.g., `08:00–10:00` and `10:00–12:00`) are permitted (`600 < 600` is `false`). Checked twice inside transactions: (a) on `createBooking` against `PENDING`, `ACCEPTED`, `IN_PROGRESS` bookings, and (b) on `updateBookingStatus` (`PENDING -> ACCEPTED`) against `ACCEPTED`, `IN_PROGRESS` bookings.
  - **Cancellation:** Enforces mandatory `reason` (`3..500` chars), records `cancellationReason`, notifies the counterpart, and releases the time slot immediately because `CANCELLED` (and `DECLINED`) bookings are excluded from conflict queries.
  - **Soft-Deletion (`deleteBooking`, `DELETE /api/bookings/:id`):** Only allowed for bookings in `PENDING`, `CANCELLED`, or `DECLINED` status (`400 CANNOT_DELETE_ACTIVE_BOOKING` otherwise), and **blocked if `booking.payment.status === 'PAID'`** (`400 CANNOT_DELETE_PAID_BOOKING`). Sets `deletedAt = new Date()` rather than executing SQL `DELETE`. (Note: No frontend UI button invokes `DELETE /api/bookings/:id`; soft-deletion is API-only.)
- **Validation Rules:** `updateBookingStatusSchema` enforces `reason.trim().length >= 3` whenever `status` is `CANCELLED` or `DECLINED`.
- **Business Rules:** Paid or active/completed bookings can never be deleted; `IN_PROGRESS` bookings require `ADMIN` intervention to cancel.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 CANNOT_DELETE_ACTIVE_BOOKING`, `400 CANNOT_DELETE_PAID_BOOKING`, `403 FORBIDDEN`, `409 BOOKING_TIME_CONFLICT`.
- **Frontend Pages/Components:** `frontend/src/pages/ClientDashboardPage.jsx` (Cancel modal/prompt), `frontend/src/pages/ArtisanDashboardPage.jsx` (Decline/Cancel controls).
- **Backend Routes/Controllers:** `PATCH /api/bookings/:id/status`, `DELETE /api/bookings/:id` (`booking.controller.js` lines 339–556).
- **Related Database Models:** `Booking`, `Payment`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/utils/availability.js` (`timesOverlap` lines 25–30); `backend/src/controllers/booking.controller.js` (lines 145–165, 412–432, 508–556).

---

### Module 11: Payment Processing or Simulation
- **Feature Name:** Simulated Rwandan Mobile Money (`MTN_MOMO`, `AIRTEL_MONEY`) & Two-Step `CASH` Settlement
- **Purpose:** Simulate localized Rwandan job payments with realistic carrier validation, transaction references, receipt generation, and deterministic failure testing without external gateway dependencies.
- **Authorized User Roles:**
  - `POST /api/bookings/:id/payments/initiate`: `CLIENT` (booking owner only).
  - `POST /api/bookings/:id/payments/confirm-cash`: `ARTISAN` (assigned artisan only).
  - `GET /api/bookings/:id/payment`, `GET /api/payments`: `CLIENT`, `ARTISAN`, `ADMIN`.
- **Exact Implemented Behavior:**
  - **Eligibility (`initiatePayment` & `confirmCashPayment`):** Booking status must strictly be `'COMPLETED'` (`400` if `PENDING`, `ACCEPTED`, `IN_PROGRESS`, `DECLINED`, or `CANCELLED`). Already `'PAID'` bookings reject re-payment with `400` (`'This booking has already been paid in full'`).
  - **Server-Enforced Amount:** Ignores any client-supplied price and strictly charges `booking.agreedPrice` (`RWF` integer).
  - **Mobile Money Simulation (`MTN_MOMO` / `AIRTEL_MONEY`):**
    - Normalizes `phoneNumber` (`+2507XXXXXXXX`) and checks carrier prefix via `getRwandaPhoneCarrier` (`utils/phone.js`): `078`/`079` -> `MTN`; `072`/`073` -> `AIRTEL`. Mismatched method/prefix returns `400`.
    - **Deterministic Failure Trigger:** Fails (`status: 'FAILED'`, `failedAt: now`, `transactionRef: null`) if `simulateFailure === true` OR normalized `phoneNumber.endsWith('000')`; persists the `FAILED` row via `upsert` and returns HTTP `400` with failure details so client can retry.
    - **Simulated Instant Approval:** Otherwise marks `status: 'PAID'`, `paidAt: now`, `simulated: true`, generates reference `MOMO-RW-<4digits>-<4digits>` or `AIRTEL-RW-<4digits>-<4digits>`, and notifies the artisan.
  - **Cash Workflow (`CASH`):**
    1. Client initiates with `method: 'CASH'` -> sets `status: 'PENDING'`, `transactionRef: 'CASH-PENDING-<6digits>'`, notifies artisan.
    2. Artisan calls `POST /api/bookings/:id/payments/confirm-cash` -> verifies booking is `'COMPLETED'` and not yet `'PAID'`, then upserts `status: 'PAID'`, `transactionRef: 'CASH-RW-<4digits>-<4digits>'`, `paidAt: now`, and notifies client.
  - **TWO CRITICAL DEFECTS DISCOVERED:**
    1. **Frontend Response Unwrapping Bug (`PaymentModal.jsx` & `ArtisanDashboardPage.jsx`):** `PaymentModal.jsx` (line 38) checks `if (res.data?.success)` and `ArtisanDashboardPage.jsx` (`handleConfirmCash`, line 264) checks `if (res.data?.success)`. Because `apiClient` already returns `response.data`, `res.data` is `{ payment }`, so `res.data?.success` is always `undefined`! The backend SQLite database **does** mark the payment `PAID`, **but** `PaymentModal` never switches to its receipt view (`setReceipt(res.data.data.payment)` never runs) until the user manually refreshes the page, and `handleConfirmCash` never triggers `fetchDashboardData()` or its success banner!
    2. **Phone Privacy Leak (`getBookingPayment`):** `GET /api/bookings/:id/payment` (`payment.controller.js` lines 373–385) returns unmasked `booking.client.phone` and `booking.artisanProfile.user.phone` without calling `sanitizeBookingPhones`, leaking counterpart phone numbers even when `booking.status === 'PENDING'`.
- **Validation Rules (`payment.validator.js`):**
  - `method`: `'MTN_MOMO'` | `'AIRTEL_MONEY'` | `'CASH'`.
  - `phoneNumber`: required when `method` is `'MTN_MOMO'` or `'AIRTEL_MONEY'`, must pass `isValidRwandaPhone`.
  - `simulateFailure`: optional boolean (`default(false)`).
- **Business Rules:** No real money is transferred (`simulated: true` on all rows); failed payments can be retried on the same `Payment` row (`upsert`); paid payments are immutable (`409 ALREADY_PAID`).
- **Error Handling:** `400 VALIDATION_ERROR`, `400 BOOKING_NOT_PAYABLE`, `400 CARRIER_MISMATCH`, `400 INVALID_PAYMENT_METHOD`, `400 INVALID_PAYMENT_STATE`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND` / `PAYMENT_NOT_FOUND`, `409 ALREADY_PAID`.
- **Frontend Pages/Components:** `frontend/src/components/PaymentModal.jsx`, `frontend/src/pages/ClientDashboardPage.jsx` (Pay Now & Printable Receipt window), `frontend/src/pages/ArtisanDashboardPage.jsx` (Confirm Cash Received button).
- **Backend Routes/Controllers:** `POST /api/bookings/:id/payments/initiate`, `POST /api/bookings/:id/payments/confirm-cash`, `GET /api/bookings/:id/payment`, `GET /api/payments` (`payment.controller.js`).
- **Related Database Models:** `Payment`, `Booking`, `Notification`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Backend simulation & carrier logic 100% implemented; Frontend `PaymentModal.jsx` and `handleConfirmCash` suffer from the `res.data?.success` interceptor mismatch bug, and `GET /api/bookings/:id/payment` bypasses phone masking on `PENDING` bookings).
- **Evidence from Source Files:** `backend/src/controllers/payment.controller.js` (lines 1–469); `backend/src/utils/phone.js` (lines 48–62); `frontend/src/components/PaymentModal.jsx` (lines 35–55); `frontend/src/pages/ArtisanDashboardPage.jsx` (lines 259–272).

---

### Module 12: Umurava Commissions, Discounts, and Artisan Earnings
- **Feature Name:** Platform Commission Policy, Discounts, & Artisan Earnings Tracking
- **Purpose:** Audit actual source-code behavior regarding platform fees, promotional discounts, refunds, and artisan revenue reporting.
- **Authorized User Roles:** `ARTISAN`, `CLIENT`, `ADMIN`.
- **Exact Implemented Behavior (Verified Strictly from Source Code):**
  1. **Umurava Platform Commissions:** **NOT IMPLEMENTED (Zero-Fee Design).** Neither `schema.prisma` nor `payment.controller.js` deducts any commission or service fee. `Payment.amount` equals 100% of `Booking.agreedPrice`. `BookingPage.jsx` (line 353) explicitly displays `"Service Fee (Umurava): 0 RWF (Free)"`, and `LandingPage.jsx` advertises `"zero middlemen fees"`.
  2. **Discounts / Promo Codes / Refunds:** **NOT IMPLEMENTED.** Zero coupon, discount, tax/VAT, or refund logic exists anywhere in the codebase. Although `PAYMENT_STATUSES.REFUNDED` is defined in `backend/src/constants/enums.js` (line 37), no controller or route ever sets `status = 'REFUNDED'`.
  3. **Artisan Earnings & Payment Ledger:**
     - **Backend:** `GET /api/payments` (`getPaymentHistory` in `payment.controller.js` lines 427–468) returns all payments belonging to the logged-in `CLIENT`, `ARTISAN`, or `ADMIN`. Furthermore, `GET /api/admin/stats` computes platform-wide `grossSettledVolumeRwf` (`SUM(amount)` where `status === 'PAID'`).
     - **Frontend:** `ArtisanDashboardPage.jsx` computes a KPI card (`Total Settled Earnings` in `RWF`, lines 318–321) by summing `b.payment?.status === 'PAID' ? b.agreedPrice : 0` from `GET /api/bookings`. However, `frontend/src/api/payment.api.js` (`getPaymentHistory`) is **never imported anywhere in `frontend/src/`**; there is no dedicated Earnings / Payment Ledger tab or payout withdrawal flow.
- **Validation Rules:** N/A for commissions/discounts (none exist).
- **Business Rules:** 100% pass-through pricing (`Payment.amount === Booking.agreedPrice`).
- **Error Handling:** Standard `authenticate` errors on `GET /api/payments`.
- **Frontend Pages/Components:** `frontend/src/pages/BookingPage.jsx` (line 353), `frontend/src/pages/ArtisanDashboardPage.jsx` (lines 318–321, 565–575), `frontend/src/pages/AdminDashboardPage.jsx` (Settled Volume KPI).
- **Backend Routes/Controllers:** `GET /api/payments` (`payment.controller.js`), `GET /api/admin/stats` (`admin.controller.js`).
- **Related Database Models:** `Payment`, `Booking`.
- **Implementation Status:**
  - **Platform Commissions & Discounts / Refunds:** **NOT IMPLEMENTED** (0 RWF fee by explicit design; no discount/refund code).
  - **Artisan Earnings Summary:** **PARTIALLY IMPLEMENTED** (KPI total card + backend `GET /api/payments` exist; dedicated Payment History UI tab is unimplemented).
- **Evidence from Source Files:** `backend/prisma/schema.prisma` (`Payment` lines 228–249 — no fee/discount columns); `frontend/src/pages/BookingPage.jsx` (line 353); `frontend/src/api/payment.api.js` (unused file).

---

### Module 13: Reviews and Ratings
- **Feature Name:** Verified Post-Completion Client Reviews, Atomic Rating Recalculation, Artisan Public Reply, & Admin Moderation
- **Purpose:** Build trust through verified 1–5 star ratings on completed bookings while allowing artisans one public response and admins moderation control.
- **Authorized User Roles:**
  - Create review (`POST /api/bookings/:id/reviews`): `CLIENT` (booking owner).
  - Reply (`POST /api/reviews/:id/reply`): `ARTISAN` (reviewed artisan).
  - Moderate (`PATCH /api/reviews/:id/hide`, `GET /api/admin/reviews`): `ADMIN`.
  - Read (`GET /api/artisans/:id/reviews`): Public.
- **Exact Implemented Behavior:**
  - `createReview`: Verifies `booking.clientId === req.user.id`, `booking.status === 'COMPLETED'` (`400 BOOKING_NOT_COMPLETED` otherwise), and no existing review on `bookingId` (`409 REVIEW_ALREADY_EXISTS`). Runs `prisma.$transaction` to create the `Review`, recalculate `ArtisanProfile.averageRating` (rounded to 2 decimals) and `totalReviews` across all `isHidden: false` reviews via `recalculateArtisanRating`, and notify the artisan (`REVIEW_SUBMITTED`).
  - `replyReview`: Verifies `review.artisanProfile.userId === req.user.id`, blocks hidden reviews (`400 REVIEW_HIDDEN`), enforces **maximum 1 reply** (`if (review.artisanReply)` -> `409 REPLY_ALREADY_EXISTS`), saves `artisanReply` and `artisanRepliedAt`, and notifies the client.
  - `hideReview`: Admin toggles `isHidden` (`true` or `false` with optional `reason`), atomically recalculates `averageRating` and `totalReviews` inside `prisma.$transaction`, and notifies the artisan if hidden.
  - **TWO FRONTEND GAPS / DEFECTS DISCOVERED:**
    1. `ReviewModal.jsx` (line 28) checks `if (res.data?.success)` instead of `if (res.success)` (Axios unwrapping bug), so after submitting a review the modal does not call `onSuccess` / `onClose` automatically even though the review is saved in SQLite!
    2. **Missing Artisan Reply UI:** Although `POST /api/reviews/:id/reply` works on the backend and `replyReview` is defined in `frontend/src/api/review.api.js` (line 13), `review.api.js` is **never imported in `ArtisanDashboardPage.jsx`** and `ArtisanDashboardPage.jsx` has no Reviews tab or reply form! (Existing replies *do* display publicly on `ArtisanDetailPage.jsx` lines 352–360.)
- **Validation Rules (`review.validator.js`):**
  - `createReviewSchema`: `rating` int `1..5`; `comment` trimmed `5..1000` chars.
  - `replyReviewSchema`: `reply` trimmed `3..500` chars.
  - `hideReviewSchema`: `isHidden` boolean; `reason` optional `<= 300` chars.
- **Business Rules:** Review creation does *not* require `Payment.status === 'PAID'`—only `Booking.status === 'COMPLETED'`; hidden reviews are excluded from `averageRating`, `totalReviews`, and public review feeds.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 BOOKING_NOT_COMPLETED`, `400 REVIEW_HIDDEN`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND` / `REVIEW_NOT_FOUND`, `409 REVIEW_ALREADY_EXISTS`, `409 REPLY_ALREADY_EXISTS`.
- **Frontend Pages/Components:** `frontend/src/components/ReviewModal.jsx`, `frontend/src/pages/ArtisanDetailPage.jsx`, `frontend/src/pages/AdminDashboardPage.jsx` (Tab 5: Reviews Moderation, lines 1130–1223 & Modal lines 1626–1686).
- **Backend Routes/Controllers:** `POST /api/bookings/:id/reviews`, `GET /api/artisans/:id/reviews`, `POST /api/reviews/:id/reply`, `PATCH /api/reviews/:id/hide`, `GET /api/admin/reviews` (`review.controller.js`, `admin.controller.js`).
- **Related Database Models:** `Review`, `ArtisanProfile`, `Booking`, `Notification`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Backend 100% implemented; Admin moderation & public display work; `ReviewModal.jsx` has `res.data?.success` UI bug; Artisan Dashboard has no UI to submit `replyReview`).
- **Evidence from Source Files:** `backend/src/controllers/review.controller.js` (lines 1–304); `frontend/src/components/ReviewModal.jsx` (lines 25–43); `frontend/src/api/review.api.js` (unused in `ArtisanDashboardPage.jsx`).

---

### Module 14: In-App Messaging
- **Feature Name:** Booking-Scoped Client-Artisan Chat & Read Receipts
- **Purpose:** Enable contextual communication between a booking's client and assigned artisan while preventing unsolicited spam and XSS injection.
- **Authorized User Roles:**
  - Read (`GET /api/bookings/:id/messages`): Booking `CLIENT`, assigned `ARTISAN`, or `ADMIN`.
  - Send / Mark Read (`POST /api/bookings/:id/messages`, `PATCH /api/bookings/:id/messages/read`): Booking `CLIENT` or assigned `ARTISAN` only (`ADMIN` explicitly blocked from sending messages, line 161).
- **Exact Implemented Behavior:**
  - **Backend (`message.controller.js`):**
    - `getBookingMessages`: Allows reading only when booking status is `'ACCEPTED'`, `'IN_PROGRESS'`, or `'COMPLETED'` (`400` on `PENDING`, `DECLINED`, or `CANCELLED`), and returns `chatMetadata.isReadOnly = true` when `'COMPLETED'`, `'CANCELLED'`, or caller is `ADMIN`. Paginates messages (`page`, `limit` up to 100) in chronological order (`createdAt asc`).
    - `sendMessage`: Allows sending **only** when booking status is `'ACCEPTED'` or `'IN_PROGRESS'` (`400` while `'PENDING'` and read-only `400` once `'COMPLETED'` or `'CANCELLED'`), enforces a **500ms per-sender in-memory anti-spam cooldown** (`429`), HTML-escapes `&`, `<`, `>`, `"`, `'` via `sanitizeHtml` before database storage, creates the `Message`, and creates a `NEW_MESSAGE` `Notification` for the receiver *only if* they do not already have an unread `NEW_MESSAGE` notification for that booking (preventing notification flooding).
    - `markMessagesAsRead`: Marks all unread incoming messages in that booking as read AND marks any unread `NEW_MESSAGE` notification for that booking as read.
  - **CRITICAL FRONTEND DEFECT (`BookingChatModal.jsx`):**
    - `BookingChatModal.jsx` calls `apiClient.get('/bookings/${booking.id}/messages')` (line 40) and checks `if (res.data?.success)` (line 41), and on send calls `apiClient.post(...)` (line 80) and checks `if (res.data?.success)` (line 85).
    - Because `apiClient` (`client.js`) already unwraps `response.data`, `res` is `{ success: true, data: { messages, ... } }` and `res.data?.success` is **always `undefined`**!
    - Consequently, **`setMessages(...)` never executes in `BookingChatModal.jsx`**—the chat modal always renders `"No messages yet"` even when messages exist in SQLite and new messages posted from the modal are persisted to the database!
    - Additionally, `sanitizeContent` HTML-encodes apostrophes/quotes (`&#39;`, `&quot;`) before saving to SQLite, which React JSX escapes a second time if rendered as text.
- **Validation Rules (`message.validator.js`):** `content` trimmed `1..1000` chars; `page >= 1`, `limit 1..100`.
- **Business Rules:** Chat is strictly tied to an existing `Booking` (no open DM inbox prior to booking); closed when booking is `DECLINED` or `CANCELLED`, and read-only in UI when `COMPLETED`.
- **Error Handling:** `400 VALIDATION_ERROR`, `400 CHAT_CLOSED`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`, `429 RATE_LIMITED`.
- **Frontend Pages/Components:** `frontend/src/components/BookingChatModal.jsx` (invoked from `ClientDashboardPage.jsx` and `ArtisanDashboardPage.jsx`).
- **Backend Routes/Controllers:** `GET /api/bookings/:id/messages`, `POST /api/bookings/:id/messages`, `PATCH /api/bookings/:id/messages/read` (`booking.routes.js` -> `message.controller.js`).
- **Related Database Models:** `Message`, `Booking`, `Notification`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Backend 100% implemented and verified by `test_phase5.js`; Frontend `BookingChatModal.jsx` fails to render/append messages due to the `res.data?.success` Axios interceptor mismatch).
- **Evidence from Source Files:** `backend/src/controllers/message.controller.js` (lines 1–271); `frontend/src/components/BookingChatModal.jsx` (lines 38–55, 79–95); `frontend/src/api/client.js` (line 36).

---

### Module 15: Notifications
- **Feature Name:** In-App Event Notification Feed & Polling Bell Dropdown
- **Purpose:** Alert users to booking updates, new chat messages, payment settlements, account/certificate verification decisions, and new reviews.
- **Authorized User Roles:** Any authenticated user (`CLIENT`, `ARTISAN`, `ADMIN`).
- **Exact Implemented Behavior:**
  - **Backend (`notification.controller.js`):**
    - `getNotifications` (`GET /api/notifications`): Returns paginated user notifications (`newest` first, optional `unreadOnly=true`) plus `unreadCount`.
    - `markNotificationRead` (`PATCH /api/notifications/:id/read`): Verifies `notification.userId === req.user.id` and sets `isRead: true`.
    - `markAllNotificationsRead` (`PATCH /api/notifications/read-all`): Bulk-updates all unread notifications for `req.user.id`.
  - **Frontend (`NotificationBell.jsx`):**
    - Polls `GET /api/notifications?limit=15` on mount and every **30 seconds** (`setInterval(..., 30000)`), displaying a red unread badge (`9+` cap), dropdown list, "Mark all read" action, and click-to-navigate via `notif.linkUrl`. (Correctly uses `if (res.success)`!)
  - **Routing Defect Discovered:**
    - `message.controller.js` (line 205), `payment.controller.js` (lines 222, 267), and `review.controller.js` (line 106) set `linkUrl: '/dashboard?booking=${bookingId}'` on notifications sent to **ARTISANS**.
    - In `App.jsx` (lines 43–49), `/dashboard` is restricted to `allowedRoles={['CLIENT']}` (artisans use `/artisan/dashboard`). Clicking those notifications as an Artisan lands on the **"Access Restricted"** screen! Moreover, neither dashboard parses `?booking=` query params to auto-focus a booking.
- **Validation Rules:** Query `page >= 1`, `limit <= 50` (coerced in controller).
- **Business Rules:** Users can only read/modify their own notifications (`403 FORBIDDEN` on cross-user ID).
- **Error Handling:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOTIFICATION_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/components/NotificationBell.jsx`, `frontend/src/components/Navbar.jsx`.
- **Backend Routes/Controllers:** `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` (`notification.routes.js` -> `notification.controller.js`).
- **Related Database Models:** `Notification`.
- **Implementation Status:** **PARTIALLY IMPLEMENTED** (Core polling, badge counts, and read-marking work; Artisan notifications from chat/payment/review carry client-only `/dashboard?booking=...` `linkUrl`).
- **Evidence from Source Files:** `backend/src/controllers/notification.controller.js` (lines 1–128); `frontend/src/components/NotificationBell.jsx` (lines 1–195); `backend/src/controllers/payment.controller.js` (lines 222, 267).

---

### Module 16: Administrator Dashboard
- **Feature Name:** Platform Analytics & Governance Command Center
- **Purpose:** Provide administrators with real-time operational KPIs, pending verification alerts, booking status distribution, and top category metrics.
- **Authorized User Roles:** `ADMIN` only (`authorize(ROLES.ADMIN)`).
- **Exact Implemented Behavior:**
  - `getAdminStats` (`GET /api/admin/stats`): Executes 7 parallel Prisma count/groupBy/aggregate/findMany queries via `Promise.all` (`admin.controller.js` lines 11–120), returning:
    - `users`: `total` (non-deleted), `byRole` (`CLIENT`, `ARTISAN`, `ADMIN`).
    - `artisans`: `total`, `byStatus` (`PENDING`, `APPROVED`, `REJECTED`).
    - `bookings`: `total` (non-deleted), `byStatus` (`PENDING`, `ACCEPTED`, `DECLINED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
    - `revenue`: `totalRwf` (`_sum.amount` where `status === 'PAID'`), `formatted`, `isSimulated: true`, `notice`.
    - `topArtisans`: top 5 `APPROVED` artisans ordered by `averageRating desc, totalReviews desc`.
    - `recentBookings`: 5 most recent non-deleted bookings with client, artisan, and payment details.
  - `AdminDashboardPage.jsx` renders 5 tabs: Overview KPIs & Booking Breakdown, Artisan Verification Queue, User Directory, Trade Categories, and Review Moderation.
- **Validation Rules:** Strict `ADMIN` JWT check.
- **Business Rules:** Soft-deleted users (`deletedAt: null`) and soft-deleted bookings (`deletedAt: null`) are excluded from active totals; only `PAID` payments count toward `grossSettledVolumeRwf`.
- **Error Handling:** `401 UNAUTHORIZED`, `403 FORBIDDEN`.
- **Frontend Pages/Components:** `frontend/src/pages/AdminDashboardPage.jsx`, `frontend/src/api/admin.api.js`.
- **Backend Routes/Controllers:** `GET /api/admin/stats` (`admin.routes.js` -> `admin.controller.js`).
- **Related Database Models:** `User`, `ArtisanProfile`, `Certificate`, `Booking`, `Payment`, `Review`, `Category`.
- **Implementation Status:** **IMPLEMENTED**
- **Evidence from Source Files:** `backend/src/controllers/admin.controller.js` (`getAdminStats` lines 16–96); `frontend/src/pages/AdminDashboardPage.jsx` (lines 580–756).

---

### Module 17: User Management and Reporting
- **Feature Name:** Admin User Directory, Filtering, & Account Soft-Deactivation / Reactivation
- **Purpose:** Allow administrators to audit all registered accounts and suspend/reinstate users without breaking relational history.
- **Authorized User Roles:** `ADMIN` only.
- **Exact Implemented Behavior:**
  - `getUsersList` (`GET /api/admin/users`): Paginates non-deleted users (`deletedAt: null`) filterable by `role` (`CLIENT` | `ARTISAN` | `ADMIN`), `isActive` (`'true'` | `'false'`), and `search` (`fullName`, `email`, `phone`), including booking/review counts (`_count`).
  - `updateUserStatus` (`PATCH /api/admin/users/:id/status`): Updates `User.isActive` (`true` or `false`) inside `prisma.$transaction` and creates a `SYSTEM` `Notification` informing the user of suspension/reactivation (with optional `reason`).
  - **Self-Lockout Guard:** `if (id === req.user.id && isActive === false)` throws `400 SELF_DEACTIVATION_FORBIDDEN` (`admin.controller.js` line 394), preventing an administrator from locking out their own account!
  - **Reporting Note:** While live dashboard KPIs and filterable tables exist, CSV/PDF export reports are **not implemented**.
- **Validation Rules (`admin.validator.js`):** `updateUserStatusSchema` requires boolean `isActive` and optional `reason` (`<= 300` chars).
- **Business Rules:** Deactivating an `ARTISAN` immediately hides them from public `GET /api/artisans` search (`user: { isActive: true }`) and blocks their JWT in `authenticate` middleware (`403 ACCOUNT_DISABLED`).
- **Error Handling:** `400 VALIDATION_ERROR`, `400 SELF_DEACTIVATION_FORBIDDEN`, `403 FORBIDDEN`, `404 USER_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/pages/AdminDashboardPage.jsx` (Tab 3: Users Directory, lines 942–1042).
- **Backend Routes/Controllers:** `GET /api/admin/users`, `PATCH /api/admin/users/:id/status` (`admin.routes.js` -> `admin.controller.js`).
- **Related Database Models:** `User`, `Notification`.
- **Implementation Status:** **IMPLEMENTED** (Interactive user governance & KPI stats implemented; downloadable CSV/PDF reporting not implemented).
- **Evidence from Source Files:** `backend/src/controllers/admin.controller.js` (`getUsersList` lines 313–379, `updateUserStatus` lines 385–440); `frontend/src/pages/AdminDashboardPage.jsx` (lines 942–1042).

---

### Module 18: File Uploads and Portfolio Management
- **Feature Name:** Artisan Portfolio Image Gallery & Vocational Certificate Uploads
- **Purpose:** Allow artisans to showcase past trade work photos and upload PDF/image vocational credentials for admin verification.
- **Authorized User Roles:** `ARTISAN` only (`authorize(ROLES.ARTISAN)`). Uploaded files served statically at `/uploads/*` (Public).
- **Exact Implemented Behavior:**
  - **Multer Configuration (`upload.middleware.js`):**
    - Auto-creates local directories `backend/uploads/portfolios`, `backend/uploads/certificates`, and `backend/uploads/avatars`.
    - Enforces `MAX_FILE_SIZE = 5 * 1024 * 1024` (**5 MB**).
    - `portfolioUpload`: allows MIME types `image/jpeg`, `image/jpg`, `image/png`, `image/webp`. Saves as `portfolio-<timestamp>-<random>.<ext>`.
    - `certificateUpload`: allows MIME types `application/pdf`, `image/jpeg`, `image/jpg`, `image/png`, `image/webp`. Saves as `cert-<timestamp>-<random>.<ext>`.
  - **Portfolio Management (`artisan.controller.js`):**
    - `uploadPortfolioImage` (`POST /api/artisans/me/portfolio`): Enforces **max 10 images per artisan** (`if (count >= 10)` unlinks uploaded file and throws `400 PORTFOLIO_LIMIT_REACHED`), stores `/uploads/portfolios/<filename>` with optional `title` and `caption`.
    - `deletePortfolioImage` (`DELETE /api/artisans/me/portfolio/:id`): Verifies `image.artisanProfileId === profile.id`, deletes DB row, and removes physical file from disk if filename starts with `'portfolio-'` (protecting shared seed sample images from deletion!).
  - **Certificate Upload (`uploadCertificate`, `POST /api/artisans/me/certificates`):**
    - Requires file and `title` (`>= 2` chars in controller), parses optional `issuingOrg` and `issueYear` (`1960 .. currentYear + 1`), creates `Certificate` with `verificationStatus: 'PENDING'`.
    - *Note:* `certificateUploadSchema` in `artisan.validator.js` (lines 49–59) is dead/unused code; validation is performed inline in `uploadCertificate` (`artisan.controller.js` lines 455–482), and artisans have no endpoint to delete a certificate once submitted.
    - *Note:* Although `uploads/avatars` directory is created on boot, no avatar upload Multer instance or endpoint exists.
- **Validation Rules:** Max `5 MB` per file; strict MIME allowlists; max `10` portfolio items; certificate `title >= 2` chars, `issueYear` `1960..currentYear+1`.
- **Business Rules:** Physical file cleanup on failed validation or portfolio deletion (while preserving seeded demo images).
- **Error Handling:** `400 FILE_TOO_LARGE` (`LIMIT_FILE_SIZE`), `400 UPLOAD_ERROR`, `400 INVALID_FILE_TYPE`, `400 FILE_REQUIRED`, `400 PORTFOLIO_LIMIT_REACHED`, `403 FORBIDDEN`, `404 IMAGE_NOT_FOUND`.
- **Frontend Pages/Components:** `frontend/src/pages/ArtisanDashboardPage.jsx` (Tab 5: Portfolio Gallery lines 1296–1413; Tab 6: Certificate Management lines 1418–1542), `frontend/src/pages/ArtisanDetailPage.jsx`.
- **Backend Routes/Controllers:** `POST /api/artisans/me/portfolio`, `DELETE /api/artisans/me/portfolio/:id`, `POST /api/artisans/me/certificates` (`artisan.routes.js` -> `upload.middleware.js` -> `artisan.controller.js`).
- **Related Database Models:** `PortfolioImage`, `Certificate`, `ArtisanProfile`.
- **Implementation Status:** **IMPLEMENTED** (Portfolio & Certificate uploads fully implemented; user Avatar file upload not implemented).
- **Evidence from Source Files:** `backend/src/middleware/upload.middleware.js` (lines 1–108); `backend/src/controllers/artisan.controller.js` (lines 364–500); `frontend/src/pages/ArtisanDashboardPage.jsx` (lines 1296–1542).

---

### Module 19: Additional Functionality Discovered During Code Inspection
1. **Rwanda Administrative Geography Metadata (`GET /api/districts`):** `backend/src/constants/districts.js` and `routes/index.js` expose all **30 official Rwandan districts** grouped across all **5 provinces** (`Kigali City`, `Northern Province`, `Southern Province`, `Eastern Province`, `Western Province`). **Status: IMPLEMENTED.**
2. **System Operational Health Check (`GET /api/health` & `GET /`):** Returns operational status, ISO timestamp, institution metadata (`AUCA Software Modeling Project 2026`), and active `NODE_ENV`. **Status: IMPLEMENTED.**
3. **National ID Privacy Masking Utility (`backend/src/utils/masking.js`):** Masks 16-digit Rwandan National IDs as `1199********0123` (first 4 + 8 asterisks + last 4) on all public and self-service endpoints (`auth.controller.js`, `artisan.controller.js`), exposing full 16-digit IDs solely on `GET /api/admin/artisans`. **Status: IMPLEMENTED.**
4. **Printable HTML Payment Receipt (`ClientDashboardPage.jsx` lines 166–224 & `PaymentModal.jsx` lines 60–115):** Generates a formatted popup print window (`window.open` + `window.print()`) displaying booking reference, transaction reference, RWF amount, method, and explicit *"Academic Simulation — No Real Funds Transferred"* watermark. **Status: IMPLEMENTED** (works from `ClientDashboardPage` once page refreshes; blocked inside `PaymentModal` prior to refresh by the `res.data?.success` bug).
5. **Privacy-Preserving Initials Avatar Component (`frontend/src/components/Avatar.jsx`):** Deterministically hashes user names into color-coded initials badges without loading third-party avatar trackers or stock portraits. **Status: IMPLEMENTED.**

---

## SECTION 3 — DATABASE ARCHITECTURE

### 3.1 Prisma Schema Inspection (`backend/prisma/schema.prisma`)
The database comprises **11 relational models** persisted in SQLite (`provider = "sqlite"`). Every primary key uses `@id @default(uuid())` (UUID v4 strings).

#### Model 1: `User`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `email` (`String`), `passwordHash` (`String`), `fullName` (`String`), `phone` (`String`), `role` (`String`, default `"CLIENT"`), `avatarUrl` (`String?`), `isActive` (`Boolean`, default `true`), `deletedAt` (`DateTime?`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:** None (root actor entity).
- **Relationships & Cardinalities:**
  - `1 : 0..1` -> `ArtisanProfile` (`artisanProfile`)
  - `1 : 0..*` -> `Booking` as Client (`clientBookings`, relation `"ClientBookings"`)
  - `1 : 0..*` -> `Review` as Client (`reviewsWritten`, relation `"ClientReviews"`)
  - `1 : 0..*` -> `Message` as Sender (`sentMessages`) and Receiver (`receivedMessages`)
  - `1 : 0..*` -> `Notification` (`notifications`)
- **Unique Constraints:** `email` (`@unique`), `phone` (`@unique`).
- **Indexes:** `@@index([role])`, `@@index([email])`, `@@index([isActive])`.
- **Business Constraints:** Soft-deleted via `deletedAt` and suspended via `isActive = false`; `phone` stored normalized (`07XXXXXXXX`).

#### Model 2: `Category`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `name` (`String`), `slug` (`String`), `description` (`String?`), `icon` (`String?`), `isActive` (`Boolean`, default `true`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:** None.
- **Relationships & Cardinalities:** `1 : 0..*` -> `ArtisanProfile`; `1 : 0..*` -> `Booking`.
- **Unique Constraints:** `name` (`@unique`), `slug` (`@unique`).
- **Indexes:** Implicit unique indexes on `name` and `slug`.
- **Business Constraints:** Never hard-deleted via API (`DELETE /api/categories/:id` sets `isActive = false`).

#### Model 3: `ArtisanProfile`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `userId` (`String`), `categoryId` (`String`), `bio` (`String?`), `yearsOfExperience` (`Int`, default `0`), `district` (`String`), `sector` (`String`), `address` (`String?`), `priceType` (`String`, default `"HOURLY"`), `startingPrice` (`Int`, RWF), `nationalIdNumber` (`String?`, 16 digits), `verificationStatus` (`String`, default `"PENDING"`), `verificationNotes` (`String?`), `averageRating` (`Float`, default `0.0`), `totalReviews` (`Int`, default `0`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:**
  - `userId` -> `User.id` (`onDelete: Cascade`)
  - `categoryId` -> `Category.id` (Prisma default `onDelete: Restrict`)
- **Relationships & Cardinalities:**
  - `1 : 1` with `User`
  - `N : 1` with `Category`
  - `1 : 0..*` -> `PortfolioImage`, `Certificate`, `AvailabilitySlot`, `DateExclusion`, `Booking` (`"ArtisanBookings"`), `Review` (`"ArtisanReviews"`).
- **Unique Constraints:** `userId` (`@unique`, enforcing strict 1-to-1 extension of `User`).
- **Indexes:** `@@index([categoryId, district, verificationStatus])` (composite search index), `@@index([district])`, `@@index([verificationStatus])`.
- **Business Constraints:** `averageRating` and `totalReviews` are denormalized aggregates updated atomically inside review create/hide transactions.

#### Model 4: `PortfolioImage`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `artisanProfileId` (`String`), `imageUrl` (`String`), `title` (`String?`), `caption` (`String?`), `createdAt` (`DateTime`, default `now()`).
- **Foreign Keys:** `artisanProfileId` -> `ArtisanProfile.id` (`onDelete: Cascade`).
- **Relationships & Cardinalities:** `N : 1` with `ArtisanProfile`.
- **Indexes:** `@@index([artisanProfileId])`.
- **Business Constraints:** Capped at 10 images per artisan in `artisan.controller.js`.

#### Model 5: `Certificate`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `artisanProfileId` (`String`), `title` (`String`), `fileUrl` (`String`), `issuingOrg` (`String?`), `issueYear` (`Int?`), `verificationStatus` (`String`, default `"PENDING"`), `rejectionReason` (`String?`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:** `artisanProfileId` -> `ArtisanProfile.id` (`onDelete: Cascade`).
- **Relationships & Cardinalities:** `N : 1` with `ArtisanProfile`.
- **Indexes:** `@@index([artisanProfileId])`.

#### Model 6: `AvailabilitySlot`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `artisanProfileId` (`String`), `dayOfWeek` (`Int?`, `0=Sunday..6=Saturday`), `specificDate` (`DateTime?`, unused), `startTime` (`String`, `"HH:mm"`), `endTime` (`String`, `"HH:mm"`), `isAvailable` (`Boolean`, default `true`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:** `artisanProfileId` -> `ArtisanProfile.id` (`onDelete: Cascade`).
- **Relationships & Cardinalities:** `N : 1` with `ArtisanProfile`.
- **Indexes:** `@@index([artisanProfileId])`.

#### Model 7: `DateExclusion`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `artisanProfileId` (`String`), `date` (`DateTime`, midnight UTC), `reason` (`String?`), `createdAt` (`DateTime`, default `now()`).
- **Foreign Keys:** `artisanProfileId` -> `ArtisanProfile.id` (`onDelete: Cascade`).
- **Relationships & Cardinalities:** `N : 1` with `ArtisanProfile`.
- **Unique Constraints:** `@@unique([artisanProfileId, date])` (prevents duplicate exclusions on the same calendar date).
- **Indexes:** `@@index([artisanProfileId])`.

#### Model 8: `Booking`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `bookingNumber` (`String`), `clientId` (`String`), `artisanProfileId` (`String`), `categoryId` (`String`), `serviceDescription` (`String`), `jobAddress` (`String`), `district` (`String`), `sector` (`String?`), `scheduledDate` (`DateTime`), `startTime` (`String`, `"HH:mm"`), `endTime` (`String`, `"HH:mm"`), `estimatedDurationHours` (`Float?`), `agreedPrice` (`Int`, RWF), `status` (`String`, default `"PENDING"`), `cancellationReason` (`String?`), `declinedReason` (`String?`), `deletedAt` (`DateTime?`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:**
  - `clientId` -> `User.id` (default `Restrict`)
  - `artisanProfileId` -> `ArtisanProfile.id` (default `Restrict`)
  - `categoryId` -> `Category.id` (default `Restrict`)
- **Relationships & Cardinalities:**
  - `N : 1` with `User` (`client`), `ArtisanProfile`, and `Category`
  - `1 : 0..1` -> `Payment` (`payment`)
  - `1 : 0..1` -> `Review` (`review`)
  - `1 : 0..*` -> `Message` (`messages`)
- **Unique Constraints:** `bookingNumber` (`@unique`, format `UMR-YYYY-XXXXXXX`).
- **Indexes:** `@@index([artisanProfileId, scheduledDate, status])` (optimizes overlap detection!), `@@index([clientId])`, `@@index([status])`, `@@index([scheduledDate])`.

#### Model 9: `Message`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `bookingId` (`String`), `senderId` (`String`), `receiverId` (`String`), `content` (`String`), `isRead` (`Boolean`, default `false`), `createdAt` (`DateTime`, default `now()`).
- **Foreign Keys:** `bookingId` -> `Booking.id` (`onDelete: Cascade`), `senderId` -> `User.id` (`Restrict`), `receiverId` -> `User.id` (`Restrict`).
- **Relationships & Cardinalities:** `N : 1` with `Booking`, `N : 1` with `User` (sender), `N : 1` with `User` (receiver).
- **Indexes:** `@@index([bookingId])`, `@@index([senderId])`, `@@index([receiverId])`.

#### Model 10: `Payment`
- **Primary Key:** `id` (`String`, `@default(uuid())`)
- **Attributes & Types:** `bookingId` (`String`), `amount` (`Int`, RWF), `method` (`String`, default `"MTN_MOMO"`), `phoneNumber` (`String?`), `transactionRef` (`String?`), `status` (`String`, default `"UNPAID"`), `failureReason` (`String?`), `simulated` (`Boolean`, default `true`), `paidAt` (`DateTime?`), `failedAt` (`DateTime?`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
- **Foreign Keys:** `bookingId` -> `Booking.id` (**`onDelete: Restrict`**).
- **Relationships & Cardinalities:** `1 : 1` with `Booking`.
- **Unique Constraints:** `bookingId` (`@unique`).
- **Indexes:** `@@index([status])`, `@@index([bookingId])`.

#### Model 11: `Notification` & Model 12 *(11th table—Review is below)*: `Review`
- **`Review` Model:**
  - **Primary Key:** `id` (`String`, `@default(uuid())`)
  - **Attributes & Types:** `bookingId` (`String`), `clientId` (`String`), `artisanProfileId` (`String`), `rating` (`Int`, `1..5`), `comment` (`String`), `artisanReply` (`String?`), `artisanRepliedAt` (`DateTime?`), `isHidden` (`Boolean`, default `false`), `hiddenReason` (`String?`), `createdAt` (`DateTime`, default `now()`), `updatedAt` (`DateTime`, `@updatedAt`).
  - **Foreign Keys:** `bookingId` -> `Booking.id` (`onDelete: Cascade`), `clientId` -> `User.id` (`Restrict`), `artisanProfileId` -> `ArtisanProfile.id` (`onDelete: Cascade`).
  - **Unique Constraints:** `bookingId` (`@unique` — enforces **at most 1 review per booking** at the database level!).
  - **Indexes:** `@@index([artisanProfileId])`, `@@index([artisanProfileId, isHidden])`, `@@index([rating])`.
- **`Notification` Model:**
  - **Primary Key:** `id` (`String`, `@default(uuid())`)
  - **Attributes & Types:** `userId` (`String`), `title` (`String`), `message` (`String`), `type` (`String`, default `"SYSTEM"`), `linkUrl` (`String?`), `isRead` (`Boolean`, default `false`), `createdAt` (`DateTime`, default `now()`).
  - **Foreign Keys:** `userId` -> `User.id` (`onDelete: Cascade`).
  - **Indexes:** `@@index([userId, isRead])`, `@@index([userId])`.

### 3.2 Actual Application Enum Definitions (`backend/src/constants/enums.js`)
| Constant Object | Allowed String Values |
| :--- | :--- |
| `ROLES` | `'CLIENT'`, `'ARTISAN'`, `'ADMIN'` |
| `VERIFICATION_STATUSES` | `'PENDING'`, `'APPROVED'`, `'REJECTED'` |
| `PRICE_TYPES` | `'HOURLY'`, `'FIXED'` |
| `BOOKING_STATUSES` | `'PENDING'`, `'ACCEPTED'`, `'DECLINED'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'CANCELLED'` |
| `PAYMENT_STATUSES` | `'UNPAID'`, `'PENDING'`, `'PAID'`, `'FAILED'`, `'REFUNDED'` *(Note: `'REFUNDED'` is never assigned in code)* |
| `PAYMENT_METHODS` | `'MTN_MOMO'`, `'AIRTEL_MONEY'`, `'CASH'` |
| `NOTIFICATION_TYPES` | `'BOOKING_UPDATE'`, `'NEW_MESSAGE'`, `'PAYMENT_UPDATE'`, `'ACCOUNT_VERIFICATION'`, `'REVIEW_SUBMITTED'`, `'SYSTEM'` *(Note: `'REVIEW_SUBMITTED'` is in `enums.js` and `review.controller.js`, though omitted in `schema.prisma` line 284 comment)* |

### 3.3 Cross-Cutting Database Design Policies
- **Soft-Deletion Behavior:**
  - `User.deletedAt` (`DateTime?`) + `User.isActive` (`Boolean`): Checked consistently in `auth.middleware.js`, `auth.controller.js`, `artisan.controller.js`, and `admin.controller.js`.
  - `Category.isActive` (`Boolean`): `DELETE /api/categories/:id` sets `isActive: false`.
  - `Booking.deletedAt` (`DateTime?`): Set by `DELETE /api/bookings/:id` and filtered out (`deletedAt: null`) in `booking.controller.js` and `admin.controller.js`. *Gap:* `message.controller.js`, `payment.controller.js`, and `review.controller.js` look up `prisma.booking.findUnique({ where: { id } })` without checking `booking.deletedAt !== null`.
- **Payment Record Preservation:** `Payment.booking` specifies `onDelete: Restrict` in `schema.prisma` (line 232), and `deleteBooking` (`booking.controller.js` line 536) additionally blocks soft-deletion when `booking.payment?.status === 'PAID'`.
- **Booking Availability & Collision Prevention:** Composite index `@@index([artisanProfileId, scheduledDate, status])` accelerates conflict lookups inside `prisma.$transaction` during both `createBooking` and `updateBookingStatus` (`PENDING -> ACCEPTED`), supplemented by `@@unique([artisanProfileId, date])` on `DateExclusion`.
- **Timestamp & Timezone Handling (`backend/src/utils/date.js`):** Calendar dates (`scheduledDate`, `DateExclusion.date`) are parsed via `parseDateStringToUTC(dateStr)` as `YYYY-MM-DDT00:00:00.000Z`, while wall-clock "today" and "current minute" comparisons are explicitly offset to **Rwanda Central Africa Time (`Africa/Kigali`, fixed `UTC+2`, no DST)** via `KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000`.
- **Currency Representation:** All monetary columns (`ArtisanProfile.startingPrice`, `Booking.agreedPrice`, `Payment.amount`) are stored as `Int` in whole Rwandan Francs (`RWF`), avoiding IEEE-754 floating-point rounding bugs.
- **Migration History Drift:** `backend/prisma/migrations/` contains 3 SQL migrations (`20261102205809_init`, `20261102213731_add_category_is_active`, `20261102222003_add_date_exclusions`), whereas Phase 5 columns (`Payment.phoneNumber`, `failureReason`, `simulated`, `failedAt`; `Review.artisanReply`, `artisanRepliedAt`, `isHidden`, `hiddenReason`) were applied to `dev.db` via `prisma db push` (`npm run prisma:push`) without generating a 4th migration folder.

### 3.4 Entity-Relationship Summary (For Constructing an IEEE SRS ER Diagram)
- **`User` (1) ---- (0..1) `ArtisanProfile`**: Optional specialization (`userId` unique FK, `Cascade`).
- **`Category` (1) ---- (0..\*) `ArtisanProfile`** and **`Category` (1) ---- (0..\*) `Booking`**: Classification (`Restrict`).
- **`ArtisanProfile` (1) ---- (0..\*) `PortfolioImage` | `Certificate` | `AvailabilitySlot` | `DateExclusion`**: Owned artisan sub-aggregates (`Cascade`).
- **`User [Client]` (1) ---- (0..\*) `Booking` (\*..0) ---- (1) `ArtisanProfile`**: Core transactional association entity linking a client, an artisan profile, and a trade category for a scheduled date/time window.
- **`Booking` (1) ---- (0..1) `Payment`**: 1-to-1 financial settlement (`bookingId` unique FK, `Restrict`).
- **`Booking` (1) ---- (0..1) `Review`**: 1-to-1 post-completion evaluation (`bookingId` unique FK, `Cascade`), also linked `(N:1)` to `User [Client]` and `ArtisanProfile`.
- **`Booking` (1) ---- (0..\*) `Message`**: Job-scoped chat thread (`Cascade`), with `senderId` and `receiverId` FKs to `User`.
- **`User` (1) ---- (0..\*) `Notification`**: Per-user event inbox (`Cascade`).

---

## SECTION 4 — REST API INVENTORY

### 4.1 Complete Express Route Inventory (53 REST Endpoints + 1 Static Mount)
All routes below were extracted directly from `backend/src/app.js` and `backend/src/routes/*.js`.

| Method | Endpoint | Description | Allowed Roles | Validation | Controller | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Root API welcome banner with `/api/health` and `/api/auth` pointers | Public | None | Inline (`app.js:62`) | `IMPLEMENTED` |
| `GET` | `/uploads/*` | Static file serving for uploaded portfolios and certificates | Public | Path resolution (`express.static`) | `express.static` (`app.js:54`) | `IMPLEMENTED` |
| `GET` | `/api/health` | System operational health check, timestamp, & AUCA metadata | Public | None | Inline (`routes/index.js:28`) | `IMPLEMENTED` |
| `GET` | `/api/districts` | Retrieve all 30 Rwandan districts grouped by 5 provinces and flat array | Public | None | Inline (`routes/index.js:46`) | `IMPLEMENTED` |
| `POST` | `/api/auth/register` | Register a new `CLIENT` or `ARTISAN` (creates `ArtisanProfile` if `ARTISAN`) | Public (Rate-limited) | `registerSchema` (`body`) + `authRateLimiter` | `auth.controller.register` | `IMPLEMENTED` |
| `POST` | `/api/auth/login` | Authenticate via email & password and issue `7d` JWT | Public (Rate-limited) | `loginSchema` (`body`) + `authRateLimiter` | `auth.controller.login` | `IMPLEMENTED` |
| `GET` | `/api/auth/me` | Retrieve current authenticated user's profile (masked National ID) | `CLIENT`, `ARTISAN`, `ADMIN` | Bearer JWT (`authenticate`) | `auth.controller.getMe` | `IMPLEMENTED` |
| `PATCH` | `/api/auth/me` | Update current user's `fullName`, `phone`, or `avatarUrl` | `CLIENT`, `ARTISAN`, `ADMIN` | `updateProfileSchema` (`body`) | `auth.controller.updateMe` | `PARTIALLY IMPLEMENTED` (Backend done; Artisan UI only) |
| `POST` | `/api/auth/change-password` | Verify `currentPassword` and update `passwordHash` | `CLIENT`, `ARTISAN`, `ADMIN` | `changePasswordSchema` (`body`) | `auth.controller.changePassword` | `PARTIALLY IMPLEMENTED` (Backend done; no Frontend UI) |
| `GET` | `/api/auth/test/client` | Diagnostic RBAC guard endpoint verifying `CLIENT` role | `CLIENT` | `authenticate` + `authorize('CLIENT')` | Inline (`auth.routes.js:56`) | `IMPLEMENTED` |
| `GET` | `/api/auth/test/artisan` | Diagnostic RBAC guard endpoint verifying `ARTISAN` role | `ARTISAN` | `authenticate` + `authorize('ARTISAN')` | Inline (`auth.routes.js:69`) | `IMPLEMENTED` |
| `GET` | `/api/auth/test/admin` | Diagnostic RBAC guard endpoint verifying `ADMIN` role | `ADMIN` | `authenticate` + `authorize('ADMIN')` | Inline (`auth.routes.js:82`) | `IMPLEMENTED` |
| `GET` | `/api/categories` | List active trade categories with verified artisan counts | Public | Query `includeInactive` *(auth missing; see Sec 2.6)* | `category.controller.getCategories` | `PARTIALLY IMPLEMENTED` (`includeInactive` dead code) |
| `POST` | `/api/categories` | Create a new trade category (auto-slugs `name` if `slug` omitted) | `ADMIN` | `createCategorySchema` (`body`) | `category.controller.createCategory` | `IMPLEMENTED` |
| `PATCH` | `/api/categories/:id` | Update category `name`, `slug`, `description`, `icon`, or `isActive` | `ADMIN` | `updateCategorySchema` (`body`) | `category.controller.updateCategory` | `IMPLEMENTED` |
| `DELETE` | `/api/categories/:id` | Soft-deactivate category (`isActive = false`) | `ADMIN` | `authenticate` + `authorize('ADMIN')` | `category.controller.deleteCategory` | `IMPLEMENTED` |
| `GET` | `/api/artisans` | Search, filter, sort, & paginate `APPROVED` active artisans | Public | `artisanFilterSchema` (`query`) | `artisan.controller.getArtisans` | `IMPLEMENTED` |
| `GET` | `/api/artisans/me` | Retrieve logged-in artisan's own full profile, certs, portfolio, slots | `ARTISAN` | `authenticate` + `authorize('ARTISAN')` | `artisan.controller.getMyArtisanProfile` | `IMPLEMENTED` |
| `PATCH` | `/api/artisans/me` | Update artisan profile fields (resets `REJECTED` -> `PENDING` on key edits) | `ARTISAN` | `updateArtisanProfileSchema` (`body`) | `artisan.controller.updateMyArtisanProfile` | `IMPLEMENTED` |
| `GET` | `/api/artisans/me/availability` | Get artisan's recurring weekly slots and future date exclusions | `ARTISAN` | `authenticate` + `authorize('ARTISAN')` | `availability.controller.getMyAvailability` | `IMPLEMENTED` |
| `PUT` | `/api/artisans/me/availability/slots` | Atomically replace artisan's weekly recurring availability slots | `ARTISAN` | `updateWeeklySlotsSchema` (`body`) + overlap check | `availability.controller.updateWeeklySlots` | `IMPLEMENTED` |
| `POST` | `/api/artisans/me/availability/exclusions` | Block off a single future calendar date (if no `ACCEPTED`/`IN_PROGRESS` jobs) | `ARTISAN` | `createDateExclusionSchema` (`body`) | `availability.controller.createDateExclusion` | `IMPLEMENTED` |
| `DELETE` | `/api/artisans/me/availability/exclusions/:id` | Delete an artisan-owned date exclusion | `ARTISAN` | Ownership check in controller | `availability.controller.deleteDateExclusion` | `IMPLEMENTED` |
| `POST` | `/api/artisans/me/portfolio` | Upload a portfolio image (`<= 5 MB`, max 10 per artisan) | `ARTISAN` | Multer `portfolioUpload.single('image')` | `artisan.controller.uploadPortfolioImage` | `IMPLEMENTED` |
| `DELETE` | `/api/artisans/me/portfolio/:id` | Delete an artisan-owned portfolio image (and disk file if `portfolio-*`) | `ARTISAN` | Ownership check in controller | `artisan.controller.deletePortfolioImage` | `IMPLEMENTED` |
| `POST` | `/api/artisans/me/certificates` | Upload a vocational certificate (`PDF`/`JPG`/`PNG`/`WEBP`, `<= 5 MB`) | `ARTISAN` | Multer `certificateUpload.single('file')` + inline checks | `artisan.controller.uploadCertificate` | `IMPLEMENTED` |
| `GET` | `/api/artisans/:id/availability` | Compute free windows & 60-min bookable slots for an artisan on `?date=` | Public | `availabilityQuerySchema` (`query`) | `availability.controller.getArtisanAvailability` | `IMPLEMENTED` |
| `GET` | `/api/artisans/:id/reviews` | Paginated public visible reviews + 1–5 star rating distribution | Public | `getArtisanReviewsQuerySchema` (`query`) | `review.controller.getArtisanReviews` | `IMPLEMENTED` |
| `GET` | `/api/artisans/:id` | Public detail profile of a single `APPROVED` active artisan | Public | Active & `APPROVED` check in controller | `artisan.controller.getArtisanById` | `IMPLEMENTED` |
| `POST` | `/api/bookings` | Create a new service booking & `UNPAID` payment record inside transaction | `CLIENT` | `createBookingSchema` (`body`) + slot/overlap checks | `booking.controller.createBooking` | `IMPLEMENTED` |
| `GET` | `/api/bookings` | List non-deleted bookings scoped to caller (`CLIENT` own, `ARTISAN` own, `ADMIN` all) | `CLIENT`, `ARTISAN`, `ADMIN` | `bookingFilterSchema` (`query`) | `booking.controller.getBookings` | `IMPLEMENTED` |
| `GET` | `/api/bookings/:id` | Get single booking details (counterpart phone masked until `ACCEPTED`) | `CLIENT` (own), `ARTISAN` (own), `ADMIN` | Participant / Admin check | `booking.controller.getBookingById` | `IMPLEMENTED` |
| `PATCH` | `/api/bookings/:id/status` | Transition booking status according to role/state matrix | `CLIENT` (own), `ARTISAN` (own), `ADMIN` | `updateBookingStatusSchema` (`body`) | `booking.controller.updateBookingStatus` | `IMPLEMENTED` |
| `DELETE` | `/api/bookings/:id` | Soft-delete `PENDING`/`CANCELLED`/`DECLINED` unpaid booking | `CLIENT` (own), `ADMIN` | State & unpaid check in controller | `booking.controller.deleteBooking` | `PARTIALLY IMPLEMENTED` (Backend done; no UI button) |
| `GET` | `/api/bookings/:id/messages` | Fetch paginated chronological messages for booking & auto-mark incoming read | `CLIENT` (own), `ARTISAN` (own), `ADMIN` | `getMessagesQuerySchema` (`query`) | `message.controller.getBookingMessages` | `PARTIALLY IMPLEMENTED` (`BookingChatModal` bug) |
| `POST` | `/api/bookings/:id/messages` | Send sanitized chat message on active booking (500ms anti-spam limit) | `CLIENT` (own), `ARTISAN` (own) | `sendMessageSchema` (`body`) | `message.controller.sendMessage` | `PARTIALLY IMPLEMENTED` (`BookingChatModal` bug) |
| `PATCH` | `/api/bookings/:id/messages/read` | Explicitly mark all incoming unread messages on booking as read | `CLIENT` (own), `ARTISAN` (own) | Participant check | `message.controller.markMessagesAsRead` | `IMPLEMENTED` |
| `POST` | `/api/bookings/:id/payments/initiate` | Initiate simulated `MTN_MOMO`, `AIRTEL_MONEY`, or `CASH` payment | `CLIENT` (own) | `initiatePaymentSchema` (`body`) + carrier check | `payment.controller.initiatePayment` | `PARTIALLY IMPLEMENTED` (`PaymentModal` bug) |
| `POST` | `/api/bookings/:id/payments/confirm-cash` | Artisan confirms receipt of pending `CASH` payment (`IN_PROGRESS`/`COMPLETED`) | `ARTISAN` (assigned) | `confirmCashPaymentSchema` (`body`) | `payment.controller.confirmCashPayment` | `PARTIALLY IMPLEMENTED` (`handleConfirmCash` bug) |
| `GET` | `/api/bookings/:id/payment` | Retrieve payment record & receipt metadata for a booking | `CLIENT` (own), `ARTISAN` (own), `ADMIN` | Participant / Admin check | `payment.controller.getBookingPayment` | `IMPLEMENTED` *(Note: leaks phone on `PENDING`)* |
| `POST` | `/api/bookings/:id/reviews` | Submit 1–5 star review on `COMPLETED` booking & recalculate artisan rating | `CLIENT` (own) | `createReviewSchema` (`body`) | `review.controller.createReview` | `PARTIALLY IMPLEMENTED` (`ReviewModal` bug) |
| `GET` | `/api/payments` | List payment transaction history scoped to caller role | `CLIENT`, `ARTISAN`, `ADMIN` | `authenticate` | `payment.controller.getPaymentHistory` | `PARTIALLY IMPLEMENTED` (Backend done; unused in UI) |
| `POST` | `/api/reviews/:id/reply` | Artisan posts single public reply (`3..500` chars) to a visible review | `ARTISAN` (reviewed) | `replyReviewSchema` (`body`) | `review.controller.replyReview` | `PARTIALLY IMPLEMENTED` (Backend done; no UI form) |
| `PATCH` | `/api/reviews/:id/hide` | Admin hides or unhides review and recalculates artisan rating | `ADMIN` | `hideReviewSchema` (`body`) | `review.controller.hideReview` | `IMPLEMENTED` |
| `GET` | `/api/notifications` | List current user's notifications with pagination & `unreadCount` | `CLIENT`, `ARTISAN`, `ADMIN` | `authenticate` | `notification.controller.getNotifications` | `IMPLEMENTED` |
| `PATCH` | `/api/notifications/read-all` | Mark all unread notifications for current user as read | `CLIENT`, `ARTISAN`, `ADMIN` | `authenticate` | `notification.controller.markAllNotificationsRead` | `IMPLEMENTED` |
| `PATCH` | `/api/notifications/:id/read` | Mark single owned notification as read | `CLIENT`, `ARTISAN`, `ADMIN` | Ownership check in controller | `notification.controller.markNotificationRead` | `IMPLEMENTED` |
| `GET` | `/api/admin/stats` | Aggregated platform KPIs (users, queue, bookings by status, RWF volume) | `ADMIN` | `authenticate` + `authorize('ADMIN')` | `admin.controller.getAdminStats` | `IMPLEMENTED` |
| `GET` | `/api/admin/artisans` | Admin artisan verification queue (includes **unmasked** 16-digit National ID) | `ADMIN` | `getArtisansQuerySchema` (`query`) | `admin.controller.getArtisansQueue` | `IMPLEMENTED` |
| `PATCH` | `/api/admin/artisans/:id/verify` | Approve or reject artisan profile (`notes >= 5` chars required on `REJECTED`) | `ADMIN` | `verifyArtisanSchema` (`body`) | `admin.controller.verifyArtisan` | `IMPLEMENTED` |
| `PATCH` | `/api/admin/certificates/:id/verify` | Approve or reject vocational certificate (`rejectionReason >= 5` chars on `REJECTED`) | `ADMIN` | `verifyCertificateSchema` (`body`) | `admin.controller.verifyCertificate` | `IMPLEMENTED` |
| `GET` | `/api/admin/users` | Paginated user directory filterable by `role`, `isActive`, and `search` | `ADMIN` | `getUsersQuerySchema` (`query`) | `admin.controller.getUsersList` | `IMPLEMENTED` |
| `PATCH` | `/api/admin/users/:id/status` | Activate or deactivate user account (blocks self-deactivation) | `ADMIN` | `updateUserStatusSchema` (`body`) | `admin.controller.updateUserStatus` | `IMPLEMENTED` |
| `GET` | `/api/admin/reviews` | Paginated admin moderation feed of all visible and hidden reviews | `ADMIN` | `authenticate` + `authorize('ADMIN')` | `admin.controller.getAdminReviews` | `IMPLEMENTED` |

### 4.2 Access Control Tier Summary
- **Public Endpoints (10 routes + `/uploads/*`):** `GET /`, `GET /api/health`, `GET /api/districts`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/categories`, `GET /api/artisans`, `GET /api/artisans/:id`, `GET /api/artisans/:id/availability`, `GET /api/artisans/:id/reviews`.
- **Authenticated Multi-Role Endpoints (14 routes):** `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/change-password`, `GET /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/status`, `DELETE /api/bookings/:id` (`CLIENT`/`ADMIN`), `GET /api/bookings/:id/messages`, `POST /api/bookings/:id/messages` (`CLIENT`/`ARTISAN`), `PATCH /api/bookings/:id/messages/read` (`CLIENT`/`ARTISAN`), `GET /api/bookings/:id/payment`, `GET /api/payments`, `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read`.
- **Client-Only Endpoints (4 routes):** `GET /api/auth/test/client`, `POST /api/bookings`, `POST /api/bookings/:id/payments/initiate`, `POST /api/bookings/:id/reviews`.
- **Artisan-Only Endpoints (12 routes):** `GET /api/auth/test/artisan`, `GET /api/artisans/me`, `PATCH /api/artisans/me`, `GET /api/artisans/me/availability`, `PUT /api/artisans/me/availability/slots`, `POST /api/artisans/me/availability/exclusions`, `DELETE /api/artisans/me/availability/exclusions/:id`, `POST /api/artisans/me/portfolio`, `DELETE /api/artisans/me/portfolio/:id`, `POST /api/artisans/me/certificates`, `POST /api/bookings/:id/payments/confirm-cash`, `POST /api/reviews/:id/reply`.
- **Administrator-Only Endpoints (12 routes):** `GET /api/auth/test/admin`, `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id`, `PATCH /api/reviews/:id/hide`, `GET /api/admin/stats`, `GET /api/admin/artisans`, `PATCH /api/admin/artisans/:id/verify`, `PATCH /api/admin/certificates/:id/verify`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/reviews`.

---

## SECTION 5 — FUNCTIONAL REQUIREMENTS EXTRACTION

### 5.1 Formal IEEE SRS Functional Requirements Table
Every requirement below reflects **verified implemented behavior** in the Umurava source code.

| Requirement ID | Functional Requirement | Priority | User Role | Implementation Evidence | Testable Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-AUTH-001** | The system shall allow unauthenticated users to register as a `CLIENT` by providing a full name (`2–100` chars), unique email, unique Rwandan mobile phone (`072`, `073`, `078`, or `079`), and password (`8–72` chars containing uppercase, lowercase, and digit). | High | Public | `auth.validator.js:24-66`; `auth.controller.js:25-140` | Submitting valid client fields to `POST /api/auth/register` returns HTTP `201`, normalized `+2507XXXXXXXX` phone, `role: "CLIENT"`, and a valid JWT. |
| **FR-AUTH-002** | The system shall allow unauthenticated users to register as an `ARTISAN` by additionally requiring an active `categoryId`, a valid Rwandan `district` (from the 30 official districts), `sector` (`>= 2` chars), and integer `startingPrice` (`1,000–10,000,000` RWF), initializing `verificationStatus` to `'PENDING'`. | High | Public | `auth.validator.js:41-66`; `auth.controller.js:50-108` | Registering with `role: "ARTISAN"` and valid trade fields returns HTTP `201` with `artisanProfile.verificationStatus === "PENDING"`; omitting `district` or `startingPrice` returns HTTP `400 VALIDATION_ERROR`. |
| **FR-AUTH-003** | The system shall reject any public registration attempt specifying `role: "ADMIN"` or using a duplicate email or normalized Rwandan phone number. | High | Public | `auth.validator.js:35`; `auth.controller.js:34-48` | `POST /api/auth/register` with `role: "ADMIN"` returns `400 VALIDATION_ERROR`; duplicate email returns `409 EMAIL_TAKEN`; `+250788123456` matching existing `0788123456` returns `409 PHONE_TAKEN`. |
| **FR-AUTH-004** | The system shall hash all user passwords using `bcryptjs` with 10 salt rounds prior to database persistence and shall never return `passwordHash` in API responses. | High | System | `auth.controller.js:62, 16-20` | Inspecting `User` row in SQLite shows `$2a$10$...` hash; `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me` JSON payloads omit `passwordHash`. |
| **FR-AUTH-005** | The system shall authenticate registered users via email and password on `POST /api/auth/login` and issue an `HS256` JWT containing `{ sub, role }` valid for `JWT_EXPIRES_IN` (`7d` default). | High | Public | `auth.controller.js:11-14, 146-205` | Valid credentials return HTTP `200` with `data.token`; wrong password or soft-deleted user returns HTTP `401 INVALID_CREDENTIALS`. |
| **FR-AUTH-006** | The system shall block deactivated users (`isActive === false`) from logging in and from accessing any authenticated endpoint even if holding an unexpired JWT. | High | System | `auth.controller.js:169-174`; `auth.middleware.js:56-62` | When `User.isActive` is set to `false`, `POST /api/auth/login` and `GET /api/auth/me` (with prior JWT) both return HTTP `403 ACCOUNT_DISABLED`. |
| **FR-AUTH-007** | The system shall rate-limit `POST /api/auth/register` and `POST /api/auth/login` to at most 50 requests per 15-minute window per IP address outside `NODE_ENV=test`. | Medium | System | `rateLimit.middleware.js:12-26`; `auth.routes.js:26-38` | Exceeding 50 auth requests from one IP within 15 minutes in development/production returns HTTP `429 RATE_LIMIT_EXCEEDED`. |
| **FR-AUTH-008** | The system shall enforce role-based access control via `authorize(...roles)` such that requests from authenticated users lacking the required role receive HTTP `403 FORBIDDEN`. | High | `CLIENT`, `ARTISAN`, `ADMIN` | `role.middleware.js:8-30`; `auth.routes.js:56-93` | Calling `GET /api/auth/test/admin` or `GET /api/admin/stats` with a `CLIENT` or `ARTISAN` JWT returns HTTP `403 FORBIDDEN`. |
| **FR-USER-001** | The system shall return the authenticated user's current profile via `GET /api/auth/me`, masking any 16-digit `nationalIdNumber` as `XXXX********XXXX`. | High | `CLIENT`, `ARTISAN`, `ADMIN` | `auth.controller.js:211-245`; `masking.js:10-20` | `GET /api/auth/me` for an artisan with ID `1199080012345678` returns `1199********5678`. |
| **FR-USER-002** | The system shall allow authenticated users to update `fullName`, `phone` (with uniqueness check), and `avatarUrl` via `PATCH /api/auth/me`. | Medium | `CLIENT`, `ARTISAN`, `ADMIN` | `auth.controller.js:251-299`; `auth.validator.js:76-90` | `PATCH /api/auth/me` with `{ "fullName": "Updated Name" }` returns `200`; using another user's phone returns `409 PHONE_TAKEN`. |
| **FR-USER-003** | The system shall allow authenticated users to change their password via `POST /api/auth/change-password` upon verifying `currentPassword` and ensuring `newPassword !== currentPassword`. | Medium | `CLIENT`, `ARTISAN`, `ADMIN` | `auth.controller.js:305-343`; `auth.validator.js:92-103` | Wrong `currentPassword` returns `401 INCORRECT_PASSWORD`; identical new password returns `400 VALIDATION_ERROR`; valid change allows login with new password. |
| **FR-CAT-001** | The system shall expose all active (`isActive === true`) service categories via `GET /api/categories`, including each category's count of `APPROVED` active artisans. | High | Public | `category.controller.js:20-58` | `GET /api/categories` returns HTTP `200` sorted alphabetically, excluding `PENDING`/`REJECTED` artisans from `_count.artisanProfiles`. |
| **FR-CAT-002** | The system shall allow an `ADMIN` to create and update trade categories with unique `name` and URL-safe `slug` values via `POST /api/categories` and `PATCH /api/categories/:id`. | Medium | `ADMIN` | `category.controller.js:64-142`; `category.validator.js:1-28` | Creating a category with duplicate `name` or `slug` returns `409 CATEGORY_EXISTS`; valid payload returns `201`. |
| **FR-CAT-003** | The system shall soft-deactivate categories (`isActive = false`) when artisans are linked (`_count.artisanProfiles > 0`) and hard-delete unused categories when `0` artisans are linked on `DELETE /api/categories/:id`. | Medium | `ADMIN` | `category.controller.js:138-183` | Calling `DELETE /api/categories/:id` on a populated category sets `isActive: false` (`200`); calling it on an empty category deletes the row (`200`). |
| **FR-ART-001** | The system shall allow an `ARTISAN` to update their trade `categoryId`, `bio` (`10–1000` chars), `yearsOfExperience` (`0–60`), `district`, `sector`, `address`, `priceType` (`HOURLY`/`FIXED`), `startingPrice` (`1,000–10,000,000` RWF), and 16-digit `nationalIdNumber` via `PATCH /api/artisans/me`. | High | `ARTISAN` | `artisan.controller.js:296-358`; `artisan.validator.js:11-44` | Valid `PATCH /api/artisans/me` updates SQLite and returns HTTP `200` with masked `nationalIdNumber`. |
| **FR-ART-002** | The system shall automatically reset an artisan's `verificationStatus` from `'REJECTED'` to `'PENDING'` when the artisan updates `nationalIdNumber`, `categoryId`, or `bio`. | Medium | `ARTISAN` | `artisan.controller.js:322-326` | Updating `bio` on a `REJECTED` artisan profile transitions `verificationStatus` to `'PENDING'` in the response and database. |
| **FR-ART-003** | The system shall allow an `ARTISAN` to upload up to 10 portfolio images (`JPEG`, `PNG`, `WEBP`, max `5 MB` each) via `POST /api/artisans/me/portfolio` and delete owned portfolio images via `DELETE /api/artisans/me/portfolio/:id`. | Medium | `ARTISAN` | `upload.middleware.js:44-63`; `artisan.controller.js:364-443` | Uploading an 11th image returns `400 PORTFOLIO_LIMIT_REACHED`; uploading `.exe` returns `400 INVALID_FILE_TYPE`; deleting another artisan's image returns `403 FORBIDDEN`. |
| **FR-ART-004** | The system shall allow an `ARTISAN` to upload vocational certificates (`PDF`, `JPEG`, `PNG`, `WEBP`, max `5 MB`) with `title` (`>= 2` chars), optional `issuingOrg`, and `issueYear` (`1960..currentYear+1`), defaulting `verificationStatus` to `'PENDING'`. | High | `ARTISAN` | `upload.middleware.js:65-85`; `artisan.controller.js:449-500` | Valid multipart upload to `POST /api/artisans/me/certificates` returns HTTP `201` with `verificationStatus: "PENDING"`. |
| **FR-SEARCH-001** | The system shall list only artisans whose `verificationStatus === 'APPROVED'`, `user.isActive === true`, and `user.deletedAt === null` on `GET /api/artisans` and `GET /api/artisans/:id`. | High | Public | `artisan.controller.js:55-60, 175-182` | `PENDING`, `REJECTED`, or deactivated artisans never appear in `GET /api/artisans` and return `404 ARTISAN_NOT_FOUND` on `GET /api/artisans/:id`. |
| **FR-SEARCH-002** | The system shall support filtering public artisans on `GET /api/artisans` by keyword (`search`), `category` (slug or UUID), `district`, `minPrice`, `maxPrice`, `minRating`, and `priceType`, plus sorting by `rating`, `price_asc`, `price_desc`, `experience`, or `newest`, with pagination (`page`, `limit <= 50`). | High | Public | `artisan.controller.js:62-145`; `artisan.validator.js:64-85` | Querying `/api/artisans?district=Gasabo&priceType=HOURLY&minPrice=5000&sortBy=price_asc` returns only matching approved artisans sorted by ascending `startingPrice`. |
| **FR-SEARCH-003** | The system shall withhold artisan telephone numbers, email addresses, unapproved certificates, hidden reviews, and unmasked National IDs on public `GET /api/artisans/:id` responses. | High | Public | `artisan.controller.js:183-244` | `GET /api/artisans/:id` omits `user.phone` and `user.email`, includes only `APPROVED` certificates and `isHidden: false` reviews, and masks `nationalIdNumber`. |
| **FR-SEARCH-004** | The system shall provide all 30 Rwandan administrative districts grouped by 5 provinces via `GET /api/districts`. | Low | Public | `routes/index.js:46-55`; `constants/districts.js:1-54` | `GET /api/districts` returns HTTP `200` with `allDistricts.length === 30` and 5 province keys. |
| **FR-AVAIL-001** | The system shall allow an `ARTISAN` to replace their weekly recurring schedule (`dayOfWeek` `0..6`, `HH:mm` `startTime` < `endTime`, `>= 30` min, max 21 slots) via `PUT /api/artisans/me/availability/slots`, rejecting overlapping windows on the same day. | High | `ARTISAN` | `availability.controller.js:146-198`; `booking.validator.js:24-48` | Submitting `08:00–12:00` and `11:00–15:00` on `dayOfWeek: 1` returns `400 OVERLAPPING_SLOTS`; non-overlapping schedule returns `200`. |
| **FR-AVAIL-002** | The system shall allow an `ARTISAN` to create and delete single-day future exclusions via `POST` and `DELETE /api/artisans/me/availability/exclusions`, rejecting past dates (`Africa/Kigali`) or dates with `ACCEPTED` or `IN_PROGRESS` bookings. | Medium | `ARTISAN` | `availability.controller.js:204-278` | Creating an exclusion on a past date returns `400 PAST_DATE`; on a date with an `ACCEPTED` booking returns `409 ACTIVE_BOOKINGS_EXIST`. |
| **FR-AVAIL-003** | The system shall compute available free windows and 60-minute bookable slots for an artisan on a requested date via `GET /api/artisans/:id/availability?date=YYYY-MM-DD` by subtracting `PENDING`, `ACCEPTED`, and `IN_PROGRESS` bookings and respecting `DateExclusion` records. | High | Public | `availability.controller.js:23-114`; `utils/availability.js:40-134` | Excluded dates return `bookableSlots: []` with `isExcluded: true`; booked intervals are subtracted from recurring slots. |
| **FR-BOOK-001** | The system shall allow authenticated `CLIENT` users to create a booking via `POST /api/bookings` for an `APPROVED` active artisan on a non-excluded current/future Kigali date/time (`30 min – 12 hr` duration) falling entirely within an active recurring `AvailabilitySlot`. | High | `CLIENT` | `booking.controller.js:52-212`; `booking.validator.js:53-92` | Valid booking returns HTTP `201` with `status: "PENDING"` and unique `UMR-YYYY-XXXXXXX` `bookingNumber`; outside working hours returns `400 OUTSIDE_WORKING_HOURS`. |
| **FR-BOOK-002** | The system shall prevent artisans from booking themselves (`SELF_BOOKING_FORBIDDEN`) and shall block `ARTISAN` or `ADMIN` roles from calling `POST /api/bookings`. | High | System | `booking.routes.js:45-50`; `booking.controller.js:88-90` | Calling `POST /api/bookings` as `ARTISAN` returns `403 FORBIDDEN`. |
| **FR-BOOK-003** | The system shall compute `agreedPrice` server-side (`Math.round(startingPrice * durationHours)` for `HOURLY`, or `startingPrice` for `FIXED`) and atomically initialize an `UNPAID` `Payment` record of equal `amount` (`0 RWF` platform fee). | High | System | `booking.controller.js:132-190` | Creating a 3-hour booking for a `5,000 RWF/hr` artisan sets `Booking.agreedPrice === 15000` and `Payment.amount === 15000` regardless of extra client JSON fields. |
| **FR-BOOK-004** | The system shall prevent overlapping bookings (`startA < endB && endA > startB`) for the same artisan on the same `scheduledDate` inside a database transaction during both booking creation and `PENDING -> ACCEPTED` confirmation. | High | System | `booking.controller.js:145-165, 412-432`; `utils/availability.js:25-30` | Requesting `09:00–11:00` when `10:00–12:00` is `PENDING`/`ACCEPTED`/`IN_PROGRESS` returns `409 BOOKING_TIME_CONFLICT`; adjacent `12:00–14:00` succeeds (`201`). |
| **FR-BOOK-005** | The system shall enforce the booking state transition matrix on `PATCH /api/bookings/:id/status`: only the assigned `ARTISAN` may transition `PENDING -> ACCEPTED`, `PENDING -> DECLINED` (with reason `>= 3` chars), `ACCEPTED -> IN_PROGRESS`, and `IN_PROGRESS -> COMPLETED`. | High | `ARTISAN` | `booking.controller.js:339-502`; `booking.validator.js:97-116` | Client attempting `PENDING -> ACCEPTED` returns `403 FORBIDDEN`; Artisan skipping `PENDING -> COMPLETED` returns `400 INVALID_STATUS_TRANSITION`. |
| **FR-BOOK-006** | The system shall allow a `CLIENT` (on `PENDING` or `ACCEPTED`), `ARTISAN` (on `ACCEPTED`), or `ADMIN` (on `PENDING`, `ACCEPTED`, or `IN_PROGRESS`) to transition a booking to `CANCELLED` with a mandatory cancellation reason (`>= 3` chars), and shall forbid all transitions out of terminal states (`COMPLETED`, `DECLINED`, `CANCELLED`). | High | `CLIENT`, `ARTISAN`, `ADMIN` | `booking.controller.js:372-406` | Client cancelling `IN_PROGRESS` booking returns `400`/`403`; cancelling `PENDING` without `reason` returns `400 VALIDATION_ERROR`; updating a `COMPLETED` booking returns `400 TERMINAL_BOOKING_STATUS`. |
| **FR-BOOK-007** | The system shall mask counterpart phone numbers (`phone: null, phoneHidden: true`) in `GET /api/bookings` and `GET /api/bookings/:id` until the booking reaches `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` (except for `ADMIN`). | High | `CLIENT`, `ARTISAN`, `ADMIN` | `booking.controller.js:25-47, 267, 326` | On a `PENDING` booking, `GET /api/bookings/:id` returns `artisanProfile.user.phone === null` for the client; once `ACCEPTED`, it returns the normalized phone. |
| **FR-BOOK-008** | The system shall soft-delete bookings (`deletedAt = now()`) via `DELETE /api/bookings/:id` only when status is `PENDING`, `CANCELLED`, or `DECLINED` and `payment.status !== 'PAID'`. | Low | `CLIENT`, `ADMIN` | `booking.controller.js:508-556` | Deleting an `ACCEPTED` or `PAID` booking returns `400 CANNOT_DELETE_ACTIVE_BOOKING` / `400 CANNOT_DELETE_PAID_BOOKING`. |
| **FR-PAY-001** | The system shall allow the booking's `CLIENT` to initiate simulated payment via `POST /api/bookings/:id/payments/initiate` strictly when booking status is `COMPLETED` and payment status is not already `PAID`. | High | `CLIENT` | `payment.controller.js:46-60` | Paying for a `PENDING` or `ACCEPTED` booking returns HTTP `400`; paying twice for a `PAID` booking returns HTTP `400` (`already been paid in full`). |
| **FR-PAY-002** | The system shall validate telecom carrier prefixes for mobile money payments: `MTN_MOMO` requires `078` or `079`, and `AIRTEL_MONEY` requires `072` or `073`. | High | `CLIENT` | `payment.controller.js:62-81`; `utils/phone.js:40-55` | Submitting `method: "MTN_MOMO"` with `0732123456` returns HTTP `400`. |
| **FR-PAY-003** | The system shall deterministically simulate mobile money payment failure (`status: 'FAILED'`, HTTP `400`) when `simulateFailure === true` or the normalized payer phone ends with `'000'`, allowing subsequent retry on the same booking. | Medium | `CLIENT` | `payment.controller.js:88-132` | Initiating `MTN_MOMO` with `0788123000` returns HTTP `400` and sets `payment.status === "FAILED"`; retrying with `0788123456` returns HTTP `200` and sets `payment.status === "PAID"` with `MOMO-RW-*` reference. |
| **FR-PAY-004** | The system shall implement a two-step `CASH` workflow where client initiation on a `COMPLETED` booking sets `Payment.status = 'PENDING'` (`CASH-PENDING-*`) and only the assigned `ARTISAN` can finalize `status = 'PAID'` (`CASH-RW-*`) via `POST /api/bookings/:id/payments/confirm-cash`. | High | `CLIENT`, `ARTISAN` | `payment.controller.js:135-186, 255-349` | Client calling `confirm-cash` returns `403`; Artisan confirming cash on non-`COMPLETED` booking returns `400`; confirming on `COMPLETED` sets `status: "PAID"`. |
| **FR-PAY-005** | The system shall preserve all `Payment` rows against relational deletion via `onDelete: Restrict` on `Payment.bookingId`. | High | System | `schema.prisma:230-232` | Attempting a raw relational delete on a `Booking` possessing a `Payment` row is rejected by SQLite/Prisma foreign key constraint. |
| **FR-REV-001** | The system shall allow a `CLIENT` to submit at most one review (`rating` integer `1–5`, `comment` `5–1000` chars) via `POST /api/bookings/:id/reviews` strictly after the booking reaches `COMPLETED` status, atomically updating `ArtisanProfile.averageRating` and `totalReviews`. | High | `CLIENT` | `review.controller.js:42-122`; `review.validator.js:6-17` | Reviewing an `IN_PROGRESS` booking returns `400 BOOKING_NOT_COMPLETED`; submitting a second review on the same booking returns `409 REVIEW_ALREADY_EXISTS`. |
| **FR-REV-002** | The system shall allow the reviewed `ARTISAN` to post at most one public reply (`3–500` chars) to a non-hidden review via `POST /api/reviews/:id/reply`. | Low | `ARTISAN` | `review.controller.js:128-190` | First reply returns HTTP `200` and populates `artisanReply`; second reply attempt returns `409 REPLY_ALREADY_EXISTS`. |
| **FR-REV-003** | The system shall allow an `ADMIN` to hide or unhide any review via `PATCH /api/reviews/:id/hide` and shall atomically recalculate the artisan's `averageRating` and `totalReviews` excluding hidden reviews. | Medium | `ADMIN` | `review.controller.js:196-235, 16-36` | Hiding a 1-star review updates `isHidden: true`, removes it from `GET /api/artisans/:id/reviews`, and recalculates `averageRating` from remaining visible reviews. |
| **FR-CHAT-001** | The system shall allow only the booking's `CLIENT` and assigned `ARTISAN` to send booking-scoped messages (`1–1000` chars) via `POST /api/bookings/:id/messages` strictly when booking status is `ACCEPTED` or `IN_PROGRESS` (blocking `PENDING`, `COMPLETED`, `CANCELLED`, and `DECLINED` with HTTP `400`), HTML-escaping message content, and enforcing a 500ms per-sender rate limit. | Medium | `CLIENT`, `ARTISAN` | `message.controller.js:128-243` | Unrelated user or `ADMIN` posting to `/messages` receives `403`; posting while `PENDING` or `COMPLETED` returns `400`; `<script>` is stored escaped as `&lt;script&gt;`. |
| **FR-CHAT-002** | The system shall allow booking participants and `ADMIN` to retrieve chronological messages on `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` bookings via `GET /api/bookings/:id/messages` and allow participants to mark incoming messages and notifications read via `PATCH /api/bookings/:id/messages/read`. | Medium | `CLIENT`, `ARTISAN`, `ADMIN` | `message.controller.js:25-122, 249-298` | `GET /api/bookings/:id/messages` returns `chatMetadata.isReadOnly === true` for `ADMIN` and `COMPLETED` bookings; `PATCH .../read` sets `isRead: true`. |
| **FR-NOTIF-001** | The system shall generate user-scoped `Notification` records on registration, booking creation/status transitions, new unread chat threads, payment state changes, review submissions/replies/hiding, and admin account/verification actions, and allow users to list and mark notifications read via `/api/notifications*`. | Medium | `CLIENT`, `ARTISAN`, `ADMIN` | `notification.controller.js:1-128` | `GET /api/notifications` returns only `req.user.id`'s notifications + `unreadCount`; `PATCH /api/notifications/:id/read` on another user's notification returns `403 FORBIDDEN`. |
| **FR-ADMIN-001** | The system shall provide `ADMIN` users with aggregated platform metrics via `GET /api/admin/stats` and a filterable artisan verification queue exposing unmasked 16-digit `nationalIdNumber` values via `GET /api/admin/artisans`. | High | `ADMIN` | `admin.controller.js:16-173` | `GET /api/admin/artisans` returns full 16-digit `nationalIdNumber` for `ADMIN` and `403 FORBIDDEN` for non-admins. |
| **FR-ADMIN-002** | The system shall allow an `ADMIN` to approve or reject artisan profiles (`PATCH /api/admin/artisans/:id/verify`) and certificates (`PATCH /api/admin/certificates/:id/verify`), requiring a minimum 5-character `rejectionReason` whenever `status === 'REJECTED'`. | High | `ADMIN` | `admin.controller.js:186-300`; `admin.validator.js:4-42` | Rejecting an artisan or certificate without `rejectionReason` (`>= 5` chars) returns `400 VALIDATION_ERROR`; approving sets `verificationStatus: "APPROVED"` and notifies the artisan. |
| **FR-ADMIN-003** | The system shall allow an `ADMIN` to list users (`GET /api/admin/users`) and suspend or reactivate accounts (`PATCH /api/admin/users/:id/status`), while preventing an administrator from deactivating their own account (`400 SELF_DEACTIVATION_FORBIDDEN`). | High | `ADMIN` | `admin.controller.js:313-440` | Admin calling `PATCH /api/admin/users/<own-id>/status` with `{ "isActive": false }` receives HTTP `400 SELF_DEACTIVATION_FORBIDDEN`. |

---

### 5.2 Missing / Unimplemented Expected Features & UI-Backend Integration Gaps
In strict compliance with IEEE SRS audit standards, the following items are **NOT** documented as completed requirements above and are explicitly isolated as gaps/defects:

1. **Modal Axios Response Unwrapping Bug (`PARTIALLY IMPLEMENTED` UI):** `BookingChatModal.jsx`, `PaymentModal.jsx`, `ReviewModal.jsx`, and `ArtisanDashboardPage.jsx` (`handleConfirmCash`) inspect `res.data?.success` instead of `res.success` (already unwrapped by `frontend/src/api/client.js`), breaking UI feedback/rendering for chat messages, instant payment receipts, cash confirmation refresh, and review modal auto-close.
2. **Umurava Platform Commissions (`NOT IMPLEMENTED` — By Design):** `0 RWF` service fee; no commission calculation, split-payout logic, or platform revenue ledger exists.
3. **Promotional Discounts, Coupons, Taxes, & Payment Refunds (`NOT IMPLEMENTED`):** No discount codes, VAT calculations, or refund endpoints (`PAYMENT_STATUSES.REFUNDED` is unused).
4. **Real Telecom Payment Gateway Webhooks (`NOT IMPLEMENTED` — Academic Simulation Only):** No live MTN MoMo API or Airtel Money API integration; payments are simulated synchronously.
5. **Password Reset / Forgot Password & Email/SMS Delivery (`NOT IMPLEMENTED`):** No forgot-password token flow, email verification, Nodemailer, or SMS gateway exists.
6. **Frontend Change-Password & Client Profile Edit UI (`NOT IMPLEMENTED` on Frontend):** Backend `PATCH /api/auth/me` (for Clients) and `POST /api/auth/change-password` (for all roles) have no UI forms.
7. **Frontend Artisan Review Reply & Payment History UI (`NOT IMPLEMENTED` on Frontend):** Backend `POST /api/reviews/:id/reply` and `GET /api/payments` have no UI views.
8. **User Avatar File Upload (`NOT IMPLEMENTED`):** `/uploads/avatars` folder is created on boot, but no Multer uploader or route exists for user avatars.
9. **Real-Time WebSockets (`NOT IMPLEMENTED`):** Chat and notifications use HTTP request/polling (30s interval on `NotificationBell`), not Socket.IO/WebSockets.
10. **Admin Deactivated Category Visibility (`DEFECT`):** `GET /api/categories` lacks optional `authenticate` middleware, so `req.user` is always `undefined` and `includeInactive=true` never returns deactivated categories to Admins.

---

## SECTION 6 — NONFUNCTIONAL REQUIREMENTS

To maintain strict IEEE SRS audit rigor, each nonfunctional dimension below separates **Verified Implemented Controls** (proven by source code) from **Proposed Measurable SRS Requirements** (recommended targets for the formal SRS document; **not** measured during this read-only audit).

| Category | Verified Implemented Controls in Source Code | Proposed Measurable IEEE SRS Requirement (For Coursework) |
| :--- | :--- | :--- |
| **1. Performance** | - Composite SQLite indexes on hot query paths: `ArtisanProfile(categoryId, district, verificationStatus)`, `Booking(artisanProfileId, scheduledDate, status)`, `Review(artisanProfileId, isHidden)`, `Notification(userId, isRead)` (`schema.prisma`).<br>- Server-side pagination (`skip`/`take`) capped at `limit <= 50` on public search and `<= 100` on admin/messages.<br>- Parallel database aggregation via `Promise.all` in `getAdminStats` (`admin.controller.js:11-76`).<br>- `5 MB` upload cap (`upload.middleware.js:23`) and `10mb` JSON body limit (`app.js:50`). | **NFR-PERF-001:** Under local/LAN load of 25 concurrent virtual users against a seeded SQLite database of up to 1,000 artisans, 95% of read API requests (`GET /api/artisans`, `GET /api/categories`) shall complete within `<= 250 ms`, and transactional write requests (`POST /api/bookings`) within `<= 500 ms`. |
| **2. Security** | - **Password Hashing:** `bcryptjs` with 10 salt rounds (`auth.controller.js:62`).<br>- **Stateless Auth & Immediate Revocation:** `HS256` JWT (`7d` default) + live DB `isActive` / `deletedAt` check in `authenticate` (`auth.middleware.js:44-62`).<br>- **RBAC & Ownership Guards:** `authorize(...roles)` + participant checks on bookings, chat, payments, reviews, and notifications.<br>- **HTTP Hardening:** `helmet` headers (`app.js:18-22`), strict `cors` allowlist (`localhost:5173`, `127.0.0.1:5173`, `CLIENT_URL`), `express-rate-limit` (`50 req / 15 min` on `/api/auth/register` & `/login`), and `500ms` chat cooldown.<br>- **Input Sanitization & Privacy:** Zod schema validation on inputs; `sanitizeHtml` XSS escaping on chat (`message.controller.js:11-19`); `maskNationalId` (`1199********0123`) everywhere outside `/api/admin/artisans`; phone masking on `PENDING` bookings (`sanitizeBookingPhones`) — *except `GET /api/bookings/:id/payment` (defect noted)*.<br>- **Security Gaps Identified:** `.env.example` contains a weak placeholder `JWT_SECRET`; `multer` checks `file.mimetype` header without magic-byte file inspection; JWT stored in `localStorage` (`AuthContext.jsx`). | **NFR-SEC-001:** All passwords shall be hashed with `bcrypt` cost factor `>= 10`; 100% of protected endpoints shall reject unauthenticated (`401`) or unauthorized (`403`) requests; and sensitive PII (16-digit National ID) shall never appear unmasked in non-admin HTTP responses. |
| **3. Reliability** | - Multi-step state mutations use atomic `prisma.$transaction(...)` blocks (`register`, `updateWeeklySlots`, `createBooking`, `updateBookingStatus`, `initiatePayment`, `confirmCashPayment`, `createReview`, `hideReview`, `sendMessage`, `verifyArtisan`, `verifyCertificate`, `updateUserStatus`).<br>- Global Express `notFoundHandler` and `errorHandler` (`error.middleware.js`) prevent unhandled promise rejections from crashing the server on invalid UUIDs, Multer errors, or Prisma constraint errors.<br>- Graceful `SIGINT`/`SIGTERM` shutdown disconnecting Prisma (`server.js:23-35`). | **NFR-REL-001:** Failed multi-table operations (e.g., booking creation + initial payment row + notification) shall roll back 100% of partial writes via ACID database transactions without leaving orphaned rows. |
| **4. Usability** | - Localized Rwandan UX: Rwandan Francs (`RWF`) integer formatting (`toLocaleString()`), all 30 Rwandan districts, `MTN_MOMO` / `AIRTEL_MONEY` / `CASH` mental models, clear verification status badges, empty-state illustrations, and 1-click demo credential pills on `LoginPage.jsx`.<br>- Explicit *"SIMULATED PAYMENT (AUCA Class Project Demo)"* notices prevent user confusion.<br>- *Usability Defect:* Modal `res.data?.success` bug prevents immediate UI feedback in Chat, Payment, and Review modals. | **NFR-USA-001:** First-time clients shall be able to discover a verified artisan by trade/district and submit a booking request in `<= 4` page transitions with inline field-level validation messages returned in human-readable English. |
| **5. Maintainability** | - Clean modular backend folder structure (`config`, `constants`, `controllers`, `middleware`, `routes`, `utils`, `validators`) using ES Modules.<br>- Centralized enums (`constants/enums.js`), reusable Zod validator middleware (`validate.middleware.js`), and domain-split Axios API clients (`frontend/src/api/*.api.js`).<br>- *Maintainability Debt:* Very large monolithic dashboard components (`AdminDashboardPage.jsx` = 1,689 lines; `ArtisanDashboardPage.jsx` = 1,556 lines) and absence of a dedicated service layer. | **NFR-MAINT-001:** All request validation schemas and domain status enumerations shall be centralized in dedicated validator/constant modules with zero duplicated raw status strings in route definitions. |
| **6. Portability** | - Embedded **SQLite** (`file:./dev.db`) requires zero external database daemon installation across Windows, macOS, and Linux.<br>- String-backed enums and integer `RWF` fields in `schema.prisma` allow straightforward migration to PostgreSQL (`provider = "postgresql"`) if deployed to cloud hosting.<br>- `path.join` / `fileURLToPath` used consistently for OS-agnostic file paths (`app.js`, `upload.middleware.js`). | **NFR-PORT-001:** The entire backend and frontend stack shall build and run locally on Windows 10/11, macOS, and Ubuntu Linux using Node.js `>= 18.x` without requiring external database servers or third-party cloud API keys. |
| **7. Availability** | - Stateless JWT architecture + lightweight `/api/health` readiness endpoint (`routes/index.js:28`).<br>- *Limitation:* Single-process Node.js + single-writer SQLite file (`dev.db`) + local disk `/uploads` directory (not horizontally scalable without shared storage and PostgreSQL). No uptime SLA exists. | **NFR-AVAIL-001:** The `/api/health` endpoint shall return HTTP `200` with system timestamp within `<= 50 ms` whenever the Node.js API process is operational. |
| **8. Data Integrity** | - Foreign key constraints enforced by Prisma/SQLite: `Payment.bookingId` uses `onDelete: Restrict` (`schema.prisma:232`) so financial ledgers can never be cascade-deleted.<br>- Unique constraints on `User.email`, `User.phone`, `Category.name`, `Category.slug`, `ArtisanProfile.userId`, `DateExclusion(artisanProfileId, date)`, `Booking.bookingNumber`, `Payment.bookingId`, and `Review.bookingId`.<br>- Soft-delete preservation on `User.deletedAt`, `Booking.deletedAt`, and `Category.isActive`.<br>- Integer `RWF` arithmetic prevents floating-point drift; `recalculateArtisanRating` recomputes averages from ground-truth visible `Review` rows inside transactions. | **NFR-INT-001:** The database shall enforce 1-to-1 uniqueness on booking reviews and payments at the schema level and prohibit hard deletion of any booking associated with a `PAID` payment record. |
| **9. Compatibility** | - Standard HTML5 / ES2022 / Tailwind CSS v3 bundle compiled by Vite (`vite.config.js`), compatible with modern evergreen browsers (Chrome, Edge, Firefox, Safari) and responsive mobile/tablet/desktop viewports (`sm:`, `md:`, `lg:` Tailwind breakpoints). | **NFR-COMP-001:** The frontend web application shall render responsively without horizontal overflow across viewport widths from `360px` (mobile) to `1920px` (desktop) on current Chrome, Edge, Firefox, and Safari browsers. |
| **10. Accessibility** | - Semantic `<nav>`, `<main>`, `<footer>`, `<form>`, `<label>`, and `aria-label` attributes on key icon buttons (e.g., `NotificationBell.jsx`, mobile menu toggle in `Navbar.jsx`), high-contrast slate/emerald/amber badges, and keyboard `required`/`minLength` form attributes.<br>- *Accessibility Gaps:* Custom modals (`BookingChatModal`, `PaymentModal`, `ReviewModal`, Admin modals) lack `role="dialog"`, `aria-modal="true"`, `Escape`-key close handlers, and focus trapping. | **NFR-ACC-001:** Interactive form controls and navigation icon buttons shall provide descriptive `<label>` or `aria-label` attributes, and modal dialogs should support keyboard `Escape` dismissal and WCAG AA text contrast (`>= 4.5:1`). |

---

## SECTION 7 — SOFTWARE TESTING AUDIT

### 7.1 Testing Frameworks, Libraries, and Configuration
- **Installed Testing Frameworks:** **NONE.** Inspection of both `backend/package.json` and `frontend/package.json` confirms there is **no** Jest, Vitest, Mocha, Chai, Supertest, JUnit, Cypress, Playwright, or React Testing Library installed, and **no `"test"` script** is configured in either `package.json`.
- **Actual Test Implementation:** The repository contains **6 custom standalone Node.js verification scripts** in `backend/src/`:
  1. `backend/src/test_phase1.js` (89 lines)
  2. `backend/src/test_phase2.js` (402 lines)
  3. `backend/src/test_phase3.js` (398 lines)
  4. `backend/src/test_phase4.js` (446 lines)
  5. `backend/src/test_phase5.js` (588 lines)
  6. `backend/src/test_phase6.js` (283 lines)
- **Execution Status:** **NOT VERIFIED** during this audit. Because all 6 scripts connect directly to `backend/prisma/dev.db` and Phases 2–6 insert/modify users, categories, bookings, exclusions, messages, payments, and reviews in the live development SQLite database, executing them would violate Critical Instruction #2 and #10 (Read-Only Audit).
- **Test Harness Inconsistency Across Phases:**
  - `test_phase1.js` imports Prisma and utility functions directly (no HTTP server needed).
  - `test_phase2.js` and `test_phase3.js` self-boot an ephemeral Express server on a random OS port (`http.createServer(app).listen(0)`), so they can run standalone.
  - `test_phase4.js`, `test_phase5.js`, and `test_phase6.js` hardcode `const BASE_URL = 'http://localhost:5000/api'`, meaning they **fail with `ECONNREFUSED`** unless `node src/server.js` is already running in a separate terminal! Also, if the external server runs under `NODE_ENV=development` (`authRateLimiter` max = 50 req / 15 min), running Phases 2–6 back-to-back (~30+ `/auth/login` & `/auth/register` calls) approaches the 50-request rate limit!

### 7.2 Classification of Existing Tests by Testing Level & Domain
- **Unit Tests (`test_phase1.js` lines 25–40):** **10 assertions** directly testing pure helper functions (`isValidRwandaDistrict`, `normalizeRwandaPhone`, `isValidRwandaPhone`, `timesOverlap`).
- **Database / Seed Integrity Tests (`test_phase1.js` lines 42–77):** **9 assertions** querying Prisma ORM directly to verify seeded categories, admin, approved/pending artisans, and clients.
- **API & Integration Tests (`test_phase2.js` – `test_phase6.js`):** **~135 HTTP `fetch` assertions** testing Express routes, middleware, Zod validators, controllers, and SQLite persistence end-to-end.
- **End-to-End (Browser / UI) Tests:** **NONE (0 tests).** Zero tests exercise the React frontend (`frontend/src/`), which explains why the `res.data?.success` Axios unwrapping bug in `BookingChatModal.jsx`, `PaymentModal.jsx`, and `ReviewModal.jsx` went undetected while backend API tests passed!
- **Code Coverage Configuration:** **NONE.** Neither `c8` / `nyc` nor `--experimental-test-coverage` is configured; zero line/branch coverage metrics exist.

### 7.3 Detailed Audit of Existing Test Files & Functional Requirement Mapping

| Test File | Execution Mechanism | Test Scenarios Verified in Source Code | Mapped Functional Requirements | Audit Execution Status |
| :--- | :--- | :--- | :--- | :--- |
| **`backend/src/test_phase1.js`** | Direct JS imports + Prisma queries against `dev.db` | - 30 Rwandan districts loaded; `'Gasabo'` & `'huye'` valid; `'Nairobi'` rejected.<br>- `normalizeRwandaPhone` (`0788...` -> `+250788...`), `072` valid, `088` rejected.<br>- `timesOverlap` (`08:00–11:00` vs `10:00–12:00` = `true`; adjacent `08:00–10:00` vs `10:00–12:00` = `false`).<br>- Seeded DB counts: 7 categories, 1 `ADMIN`, `>= 5` `ARTISAN`s (`APPROVED` + `PENDING`), `>= 3` `CLIENT`s. | `FR-SEARCH-004`, `FR-AUTH-001`, `FR-BOOK-004` | **NOT VERIFIED** |
| **`backend/src/test_phase2.js`** | Ephemeral `http.createServer(app)` on port `0` | - `CLIENT` & `ARTISAN` registration (`201`), `passwordHash` omitted, `PENDING` artisan profile created.<br>- Duplicate email (`409`), weak password (`400`), invalid Rwandan phone (`400`), `role: 'ADMIN'` blocked (`400`).<br>- Login success (`200`), wrong password (`401`), unknown email (`401`), inactive user (`403`), soft-deleted user (`401`).<br>- `GET /api/auth/me` token validation, missing/invalid JWT (`401`), RBAC guards `/api/auth/test/{client,artisan,admin}` (`200` for matching role, `403` for cross-role). | `FR-AUTH-001` .. `FR-AUTH-006`, `FR-AUTH-008`, `FR-USER-001` | **NOT VERIFIED** |
| **`backend/src/test_phase3.js`** | Ephemeral `http.createServer(app)` on port `0` | - Public `GET /api/categories`; `CLIENT` blocked (`403`) & `ADMIN` allowed (`201`/`200`) on category create, update, delete unused, and soft-deactivate populated category.<br>- `GET /api/artisans` hides `PENDING` artisans, omits `nationalIdNumber` & `phone`, filters by `category`, `district`, `minPrice`/`maxPrice`, `minRating`, `search`, `page`/`limit`, rejects invalid district (`400`).<br>- `GET /api/artisans/:id` (`200` for approved, `404` for pending).<br>- `GET`/`PATCH /api/artisans/me`, `POST`/`DELETE /api/artisans/me/portfolio` (with cross-artisan `403` check), and `POST /api/artisans/me/certificates` multipart upload. | `FR-CAT-001` .. `FR-CAT-003`, `FR-ART-001`, `FR-ART-003`, `FR-ART-004`, `FR-SEARCH-001` .. `FR-SEARCH-003` | **NOT VERIFIED** |
| **`backend/src/test_phase4.js`** | External `http://localhost:5000/api` | - Public `GET /api/artisans/:id/availability`, `GET /api/artisans/me/availability`, add/delete `DateExclusion`, day-off blocks booking (`400`).<br>- Rejects past date (`400`), outside working hours (`400`), self-booking (`403`).<br>- Creates `PENDING` booking (`201`) with `UMR-*` number & masked counterpart phone (`null`).<br>- Overlap checks: exact duplicate (`409`), interior overlap (`409`), start straddle (`409`), adjacent slot allowed (`201`), concurrent `Promise.all` race condition.<br>- Lifecycle transitions: `PENDING -> ACCEPTED` (unmasks phone!), invalid skip `ACCEPTED -> COMPLETED` (`400`), client blocked from `IN_PROGRESS` (`403`), `ACCEPTED -> IN_PROGRESS -> COMPLETED`, decline/cancel reason rules, `DELETE /api/bookings/:id` soft-delete, and notifications check. | `FR-AVAIL-001` .. `FR-AVAIL-003`, `FR-BOOK-001` .. `FR-BOOK-008`, `FR-NOTIF-001` | **NOT VERIFIED** |
| **`backend/src/test_phase5.js`** | External `http://localhost:5000/api` | - `FIXED` (3 hrs charged 1x `startingPrice`) vs `HOURLY` (2 hrs charged 2x `startingPrice`) calculation.<br>- Chat blocked while `PENDING` (`400`) and after `COMPLETED` (`400`); outsiders `403`; `ADMIN` read-only (`200` GET, `403` POST); XSS escaping (`&lt;script&gt;`); single unread `NEW_MESSAGE` notification rule; `PATCH .../messages/read`.<br>- Payment blocked before `COMPLETED` (`400`); carrier prefix mismatch (`072` on `MTN_MOMO` -> `400`, `078` on `AIRTEL_MONEY` -> `400`); tampered `amount` ignored; simulated failure (`000` suffix / `simulateFailure: true` -> `400` + `FAILED`); valid `MTN_MOMO` -> `PAID`; double payment blocked (`400`); two-step `CASH` initiation & artisan-only `confirm-cash`.<br>- Review blocked before `COMPLETED` (`400`); valid review (`201`) & duplicate review blocked (`409`); `replyReview` & duplicate reply blocked (`409`); admin `hideReview` (`isHidden: true`) recalculates `averageRating`. | `FR-BOOK-003`, `FR-CHAT-001`, `FR-CHAT-002`, `FR-PAY-001` .. `FR-PAY-004`, `FR-REV-001` .. `FR-REV-003`, `FR-NOTIF-001` | **NOT VERIFIED** |
| **`backend/src/test_phase6.js`** | External `http://localhost:5000/api` | - Non-admin RBAC (`CLIENT`/`ARTISAN` -> `403`, unauth -> `401`) on `/api/admin/*`.<br>- Unmasked 16-digit `nationalIdNumber` returned in `/api/admin/artisans` and omitted in public `/api/artisans`.<br>- Approve & reject artisan (`rejectionReason` required -> `400` without reason) and approve/reject certificate.<br>- Admin user search, self-deactivation blocked (`400`), client deactivation blocks login (`403`), reactivation restores login (`200`).<br>- Admin review moderation list (`GET /api/admin/reviews`) and platform stats (`GET /api/admin/stats`). | `FR-AUTH-006`, `FR-AUTH-008`, `FR-ADMIN-001` .. `FR-ADMIN-003` | **NOT VERIFIED** |

### 7.4 Critical Test Defect & Missing Testing Gaps Identified
1. **Test Cleanup Bug in `test_phase6.js` (Lines 158–162 & 190–194):** At the end of its artisan/certificate verification tests, `test_phase6.js` attempts to revert seeded pending welder Eric Nshimyumuremyi back to `'PENDING'` by calling `PATCH /api/admin/artisans/:id/verify` and `PATCH /api/admin/certificates/:id/verify` with `{ status: 'PENDING' }` (without asserting the response!). Because `verifyArtisanSchema` and `verifyCertificateSchema` only permit `z.enum(['APPROVED', 'REJECTED'])`, both cleanup requests silently fail with HTTP `400`, leaving Eric in `'REJECTED'` state in `dev.db` and causing subsequent runs of `test_phase1.js` (line 71) to **fail** until `npm run prisma:seed` is re-run!
2. **Untested Backend Endpoints & Branches:**
   - `PATCH /api/auth/me` (`updateMe`) and `POST /api/auth/change-password` (`changePassword`) have **zero automated tests**.
   - `PUT /api/artisans/me/availability/slots` (`updateWeeklySlots` overlapping-slot rejection & replacement) is **not tested** in `test_phase4.js`.
   - `GET /api/payments` (`getPaymentHistory`), `GET /api/bookings/:id/payment`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `GET /api/districts`, and `GET /api/health` have **no dedicated assertions**.
   - Rate limiting (`429` on `authRateLimiter` and `429` on `500ms` chat spam), Multer `5 MB` file-size boundary (`LIMIT_FILE_SIZE`), 10-image portfolio cap (`PORTFOLIO_LIMIT_REACHED`), and `REJECTED -> PENDING` auto-reset on `PATCH /api/artisans/me` are **untested**.
3. **Zero Frontend Component / Integration / E2E Tests:** No automated tests verify React components, Axios response handling, or modal state transitions.

---

## SECTION 8 — BLACK-BOX AND WHITE-BOX TESTING OPPORTUNITIES

### 8.1 Black-Box Testing Opportunities (Equivalence Partitioning & Boundary Value Analysis)
The following black-box test cases target the **actual implemented validation rules and business logic** of Umurava without inspecting internal code structure during execution.

| Domain | Technique | Test Case Description & Concrete Inputs | Expected Result | Already in `test_phase*.js`? |
| :--- | :--- | :--- | :--- | :--- |
| **1. Registration (`POST /api/auth/register`)** | **BVA** (Password Length & Complexity) | Test `password` length at `7` chars (`Pass12!`), `8` chars (`Pass123!`), `72` chars (valid max), and `73` chars; plus `8` chars missing uppercase (`pass1234`) or digit (`Password!`). | `7`, `73`, no-upper, no-digit -> `400`; `8` and `72` -> `201`. | Partial (only `6`-char `'simple'` tested in `test_phase2.js`) |
| **1. Registration (`POST /api/auth/register`)** | **BVA** (`startingPrice` & `nationalIdNumber`) | Artisan `startingPrice` at `999`, `1000`, `10000000`, `10000001` RWF; `nationalIdNumber` at `15` digits, `16` digits (`1199880012345678`), `17` digits, and `16` chars with letter (`119988001234567A`). | `999`, `10000001`, `15`/`17`/alpha ID -> `400`; `1000`, `10000000`, `16`-digit ID -> `201`. | **No** (Needs creation) |
| **2. Login (`POST /api/auth/login`)** | **EP** (Account States) | Partition 1: Active valid user (`200`); Partition 2: Wrong password (`401`); Partition 3: Non-existent email (`401`); Partition 4: `isActive: false` (`403`); Partition 5: `deletedAt !== null` (`401`). | Exact status codes & anti-enumeration message parity between P2, P3, and P5. | **Yes** (`test_phase2.js`) |
| **3. Artisan Search (`GET /api/artisans`)** | **EP & BVA** (Filters & Pagination) | `minRating` at `-0.1` (`400`), `0` (`200`), `5.0` (`200`), `5.1` (`400`); `limit` at `0` (`400`), `1` (`200`), `50` (`200`), `51` (`400`); `priceType` in `{HOURLY, FIXED, DAILY}`; `district` in `{Gasabo, KigaliCity}`. | Out-of-bounds/invalid enums -> `400`; valid bounds -> `200` with matching `APPROVED` artisans only. | Partial (happy paths & invalid district tested; BVA bounds missing) |
| **4. Booking Validation (`POST /api/bookings`)** | **BVA & EP** (Time & Duration) | Slot `08:00–17:00`: test `07:59–09:00` (`400` outside hours), `08:00–09:00` (`201` left boundary), `16:00–17:00` (`201` right boundary), `16:00–17:01` (`400`), `10:00–10:00` (`400` `startTime < endTime`), past date vs future date, and overlap partitions (before, left-straddle, inside, exact, right-straddle, adjacent). | Strict boundary inclusion (`08:00` and `17:00` allowed; `1` min outside rejected `400`; overlaps `409`; adjacent `201`). | Partial (past, 02:00 AM, overlaps, & adjacent tested; 1-min BVA edges missing) |
| **5. Booking Cancellation (`PATCH /api/bookings/:id/status`)** | **State-Transition & Role Matrix** | Cancel from `PENDING` (Client `200`, Artisan `403`/`400`), `ACCEPTED` (Client `200`, Artisan `200`), `IN_PROGRESS` (Client `400`/`403`, Artisan `400`, Admin `200`), `COMPLETED` (all roles `400` terminal). | Enforces exact state-role transition table. | Partial (Client cancel & terminal tested; Admin `IN_PROGRESS` cancel untested) |
| **6. Payment Validation (`POST .../payments/initiate`)** | **EP** (Carrier Prefixes & Amount Tampering) | Partition prefixes `{078, 079}` x `{MTN_MOMO, AIRTEL_MONEY}` and `{072, 073}` x `{MTN_MOMO, AIRTEL_MONEY}`, landline `0252580000`, suffix `...000` failure trigger, and injected JSON `{ "amount": 1 }`. | Valid carrier match -> `200` (`amount === agreedPrice`); mismatch/landline/`...000` -> `400`. | **Yes** (`test_phase5.js` — except landline BVA) |
| **7. Role-Based Authorization (RBAC)** | **Access Control Matrix** | Execute requests across `{Unauthenticated, CLIENT, ARTISAN_OWNER, ARTISAN_OUTSIDER, ADMIN}` against `/api/admin/*`, `POST /api/bookings`, `POST /api/artisans/me/portfolio` (`5.0 MB` vs `5.1 MB` BVA), `POST /api/bookings/:id/messages`, and `POST /api/bookings/:id/payments/confirm-cash`. | `401` unauth, `403` wrong role/outsider, `200`/`201` authorized owner/role. | Mostly **Yes** (Multer `5 MB` BVA & portfolio `10`-item BVA missing) |

---

### 8.2 White-Box Testing Opportunities (Structural & Logic Coverage)
Because Umurava's backend is modular JavaScript (ES Modules), the following actual functions provide ideal targets for unit-level white-box structural testing (using Node's built-in `node:test`, Vitest, or Jest):

1. **Statement & Branch Coverage — `normalizeRwandaPhone` & `getRwandaPhoneCarrier` (`backend/src/utils/phone.js:15-47`):**
   - *Internal Branches:* (1) `!phone || typeof phone !== 'string'` -> `null`; (2) `cleaned.match(RW_PHONE_REGEX)` miss -> `null`; (3) match -> `+250${subscriberNumber}`; (4) `getRwandaPhoneCarrier` prefix `'78' || '79'` -> `'MTN'`; (5) `'72' || '73'` -> `'AIRTEL'`; (6) unreachable defensive `return null` on line 46 (demonstrates dead-code detection via white-box branch analysis since `RW_PHONE_REGEX` already restricts `7[2389]`).
   - *Status:* Partially covered in `test_phase1.js` (missing non-string/null input branch and formatting characters `[\s\-()]` branch).

2. **Decision & Multiple-Condition Coverage (MC/DC) — `timesOverlap` & `computeFreeWindows` (`backend/src/utils/availability.js:25-95`):**
   - *Target Expression:* `toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB)` (`availability.js:28`) and the interval-splitting loop inside `computeFreeWindows` (no overlap, full engulfing `bStart <= wStart && bEnd >= wEnd`, left-trim `bStart <= wStart && bEnd < wEnd`, right-trim `bStart > wStart && bEnd >= wEnd`, and interior split creating two windows `[wStart, bStart]` + `[bEnd, wEnd]`).
   - *Status:* Only 2 cases of `timesOverlap` are unit-tested in `test_phase1.js`; the 5 internal interval-splitting branches of `computeFreeWindows` have **zero direct unit tests** (must be created).

3. **Condition & Boundary Control-Flow Testing — `maskNationalId` (`backend/src/utils/masking.js:10-20`):**
   - *Internal Branches:* `!nid || typeof nid !== 'string'` -> `null`; `cleaned.length < 8` -> `'****'`; `cleaned.length >= 8` -> `${slice(0,4)}********${slice(-4)}`.
   - *Status:* **Zero direct unit tests** (must be created).

4. **Control-Flow & Cyclomatic Complexity Path Testing — `updateBookingStatus` (`backend/src/controllers/booking.controller.js:339-502`):**
   - *Structure:* High cyclomatic complexity (`V(G) >= 14`) combining participant authorization (`isClient`, `isArtisan`, `isAdmin`), terminal-state guard, transition map validation, per-transition role guards, `PENDING -> ACCEPTED` transactional overlap loop, reason persistence, and counterpart notification routing.
   - *Status:* Partial black-box HTTP coverage in `test_phase4.js`; full path coverage (especially `ADMIN` cancelling `IN_PROGRESS` and race-conflict during `PENDING -> ACCEPTED`) needs white-box/integration tests.

5. **Control-Flow & Transaction Path Testing — `initiatePayment` (`backend/src/controllers/payment.controller.js:20-249`) & `recalculateArtisanRating` (`backend/src/controllers/review.controller.js:16-36`):**
   - *Structure:* `initiatePayment` contains 9 distinct exit paths (`404` missing, `403` non-owner, `400` non-completed, `400` already paid, `400` MTN mismatch, `400` Airtel mismatch, `400` simulated failure `simulateFailure || endsWith('000')`, `200` `CASH` pending, `200` `MOMO`/`AIRTEL` paid). `recalculateArtisanRating` contains the `totalReviews === 0` zero-division guard (`averageRating = 0.0`) vs `Math.round((sum / count) * 100) / 100`.
   - *Status:* Most HTTP paths exercised in `test_phase5.js`, EXCEPT the `totalReviews === 0` division-by-zero branch when an artisan's *only* review is hidden by an Admin (must be created!).

---

## SECTION 9 — JUNIT COMPATIBILITY ASSESSMENT

Because the AUCA Software Testing lecturer has referenced **JUnit**, whereas Umurava is implemented entirely in **Node.js (ES Modules) + Express + Prisma + React**, the following architectural assessment resolves how JUnit relates to this codebase:

### 9.1 Can JUnit Directly Unit-Test the Existing JavaScript Backend?
- **No.** **JUnit 5 (JUnit Jupiter)** executes exclusively on the **Java Virtual Machine (JVM)** and compiles/invokes Java/Kotlin/Groovy bytecode. It **cannot** directly `import`, mock, or measure white-box statement/branch coverage of Node.js ES Module functions (`backend/src/utils/phone.js`, `availability.js`, Express controllers, or `@prisma/client`) running inside the V8 JavaScript runtime. (Running JS inside GraalVM only to invoke JUnit would break Node-native `bcryptjs`, `multer`, Express, and Prisma's native Rust query engine binary.)

### 9.2 Can Java / JUnit HTTP Integration Tests Test the Express REST API Without Changing the Application?
- **Yes — 100% cleanly for Black-Box API & Integration Testing.** Because Umurava exposes a standard JSON-over-HTTP REST API on `http://localhost:5000/api`, an external **Java 17/21 + Maven/Gradle + JUnit 5** test suite (using `java.net.http.HttpClient` or **REST Assured**) can send `GET`, `POST`, `PATCH`, `PUT`, and `DELETE` requests to the running Node.js Express server and assert HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), JSON response payloads, JWT authentication, RBAC rules, BVA/EP inputs, booking conflict detection, and payment simulation **without modifying a single line of Umurava's JavaScript source code**.
- *Bonus Compatibility:* Both **Vitest** and **Jest** (via `jest-junit`) and Node's built-in `node --test --test-reporter=junit` also natively export **JUnit XML test reports** if CI/grading tools expect JUnit report format.

### 9.3 Most Appropriate JavaScript Testing Framework for the Existing Backend
- **Vitest (`vitest` + `supertest` + `@vitest/coverage-v8`)** is the single best native fit for Umurava because:
  1. The project already uses **ES Modules (`"type": "module"`)** and **Vite (`^5.4.11`)** on the frontend; Vitest supports ESM out-of-the-box without experimental Babel/CommonJS flags that complicate Jest in ESM Node projects.
  2. `supertest` binds directly to `backend/src/app.js` in-memory without needing an external running server on port `5000`.
  3. `@vitest/coverage-v8` produces exact **statement, branch, function, and line white-box coverage tables** for the Software Testing report.
  - *(Zero-dependency alternative:* Node.js `>= 20` built-in `node:test` + `node:assert` + `--experimental-test-coverage` requires installing zero npm packages at all.)*

### 9.4 Is a Separate Java Testing Module Necessary?
- **Only if the lecturer strictly mandates `.java` source files importing `org.junit.jupiter.api.*`.**
  - Technically, a Java module is **unnecessary** (and inferior for white-box coverage, since Java HTTP tests cannot measure V8 internal branch coverage of JS functions unless paired with Node's `NODE_V8_COVERAGE`).
  - Academically, however, some AUCA Software Testing rubrics explicitly require JUnit 5 annotations (`@Test`, `@ParameterizedTest`, `@CsvSource`, `@BeforeAll`, `@Order`). Confirming this single policy point with the lecturer avoids any grading penalty.

### 9.5 Simplest Academically Defensible Testing Approach Preserving the Completed Application
1. **Confirm Lecturer Policy First:** Ask whether **Vitest + Supertest** (xUnit-equivalent JS framework with V8 white-box coverage + JUnit XML output) is accepted, or if **JUnit 5 (`.java`)** is mandatory.
2. **If JS Frameworks Are Permitted (Recommended Best Practice):** Add a non-invasive `/tests` suite using **Vitest + Supertest** running against a disposable copy of `dev.db` (`DATABASE_URL="file:./test.db"` with `NODE_ENV=test`), covering both **White-Box Unit Tests** (`phone.js`, `availability.js`, `masking.js`, `date.js`) and **Black-Box API Tests** (`app.js`).
3. **If JUnit 5 Is Strictly Required:** Keep the existing Node.js application completely untouched, and create an isolated `/qa-junit-tests` Maven folder containing **JUnit 5 + REST Assured** black-box API tests (`@ParameterizedTest` for EP/BVA) targeting `http://localhost:5000/api`, paired with lightweight Node `node:test` scripts for white-box JS unit coverage.

---

## SECTION 10 — IEEE SRS READINESS ASSESSMENT

Evaluation of whether the inspected repository provides sufficient verified evidence to author a complete **IEEE Std 830 / ISO/IEC/IEEE 29148 Software Requirements Specification (SRS)**:

| IEEE SRS Section | Readiness Level | Evidence Available in Codebase | Missing Information Requiring Student / Stakeholder Clarification |
| :--- | :--- | :--- | :--- |
| **1. Introduction** *(Purpose, Scope, Definitions, Acronyms, References, Overview)* | **READY (95%)** | Project purpose, Kinyarwanda domain terminology (*Umurava*), Rwandan institutional acronyms (AUCA, RTB, WDA, RWF, MoMo, CAT), and system scope are thoroughly evidenced in `README.md`, `docs/SRS.md`, and code constants. | Student author names, AUCA student IDs, lecturer name, course code, and submission date for the title block. |
| **2. Overall Description** *(Product Perspective, Functions, User Classes, Operating Environment, Constraints, Assumptions)* | **READY (95%)** | Complete 3-role user hierarchy (`CLIENT`, `ARTISAN`, `ADMIN`), Node/React/SQLite runtime constraints, academic payment simulation assumptions, and zero-commission policy are fully verified. | Confirm whether Umurava is intended strictly as a standalone web prototype or part of a planned future mobile/USSD ecosystem in the "Product Perspective" narrative. |
| **3. External Interface Requirements** *(User, Hardware, Software, Communications Interfaces)* | **READY (100%)** | All 9 frontend pages, modals, responsive layouts, 53 HTTP/JSON REST endpoints, `/uploads` multipart interface, JWT `Authorization` headers, CORS policy, and SQLite Prisma interface are 100% documented in Sections 1–4 of this audit. | None — completely derivable from code. |
| **4. System Features & Functional Requirements** | **READY (95%)** | 40 formal `"The system shall..."` requirements (`FR-AUTH-001` through `FR-ADMIN-003`) with exact validation bounds, status codes, and acceptance criteria are extracted in Section 5. | **Clarification Needed:** Should the 4 modal UI bugs (`res.data?.success` in Chat/Payment/Review/Cash) and missing UI screens (`change-password`, `replyReview`, `paymentHistory`) be documented as *"Known Defects under Test"* or fixed in a controlled pre-testing patch? |
| **5. Nonfunctional Requirements** *(Performance, Security, Safety, Quality Attributes)* | **PARTIALLY READY (80%)** | Security, data integrity, portability, and reliability controls are proven in code (Section 6). | Quantitative SLA targets (exact target response time in ms, concurrent user count, availability %) are not empirically benchmarked yet—students must confirm the proposed targets in Section 6. |
| **6. Other Requirements** *(Database, Legal/Privacy, Localization, Business Rules)* | **READY (100%)** | All 11 Prisma models, `Africa/Kigali` (`UTC+2`) rules, 30 Rwandan districts, integer `RWF` currency, National ID masking, and `onDelete: Restrict` ledger rules are verified in Section 3. | Optionally cite Rwanda Law No. 058/2021 Relating to the Protection of Personal Data and Privacy if required by lecturer rubric. |
| **7. Appendices & Analysis Models** *(ER Diagram, Use Case, State Machine, Sequence Diagrams, RTM)* | **READY (100%)** | `docs/ER_DIAGRAM.md` and `docs/UML_DIAGRAMS.md` already provide Mermaid ER, Use Case, Sequence, Activity, State, and Class diagrams, supplemented by the RTM in Section 11 below. | None. |

---

## SECTION 11 — REQUIREMENTS TRACEABILITY MATRIX (RTM)

Preliminary end-to-end Requirements Traceability Matrix linking every verified Functional Requirement (`Section 5`) to its implementation, REST endpoint, existing test script, and proposed formal test case:

| Requirement ID | Feature | Source File | API Endpoint | Existing Test (`NOT VERIFIED`) | Proposed Test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-AUTH-001** | Client Registration & `+250` Normalization | `auth.controller.js`, `auth.validator.js`, `utils/phone.js` | `POST /api/auth/register` | `test_phase1.js`, `test_phase2.js` | `BB-REG-BVA-01` (Password `7/8/72/73` chars & phone formats) | `IMPLEMENTED` |
| **FR-AUTH-002** | Artisan Registration (`PENDING` init) | `auth.controller.js`, `auth.validator.js` | `POST /api/auth/register` | `test_phase2.js` | `BB-REG-BVA-02` (`startingPrice` `999/1000/10M/10M+1` & `16`-digit NID) | `IMPLEMENTED` |
| **FR-AUTH-003** | Block Public `ADMIN` Reg & Duplicate Email/Phone | `auth.validator.js`, `auth.controller.js` | `POST /api/auth/register` | `test_phase2.js` | `BB-REG-EP-03` (Cross-format duplicate phone `078...` vs `+25078...`) | `IMPLEMENTED` |
| **FR-AUTH-004** | `bcrypt` Hashing (10 rounds) & Hash Omission | `auth.controller.js` | `POST /api/auth/register`, `POST /api/auth/login` | `test_phase2.js` | `WB-SEC-01` (Assert `$2a$10$` DB hash & response schema check) | `IMPLEMENTED` |
| **FR-AUTH-005** | Email/Password Login & `7d` JWT Issuance | `auth.controller.js` | `POST /api/auth/login` | `test_phase2.js` | `BB-LOG-EP-01` (Valid, wrong password, unknown email, soft-deleted) | `IMPLEMENTED` |
| **FR-AUTH-006** | Immediate Block of Deactivated Users (`isActive: false`) | `auth.controller.js`, `auth.middleware.js` | `POST /api/auth/login`, All Auth Routes | `test_phase2.js`, `test_phase6.js` | `INT-SEC-02` (Mid-session deactivation with active JWT -> `403`) | `IMPLEMENTED` |
| **FR-AUTH-007** | Auth Brute-Force Rate Limiter (`50 / 15m`) | `rateLimit.middleware.js`, `auth.routes.js` | `POST /api/auth/register`, `POST /api/auth/login` | *None* | `INT-SEC-03` (51st rapid request in non-test env -> `429`) | `IMPLEMENTED` |
| **FR-AUTH-008** | Role-Based Access Control (`authorize`) | `role.middleware.js`, `auth.routes.js` | `/api/auth/test/*`, `/api/admin/*` | `test_phase2.js`, `test_phase6.js` | `BB-RBAC-01` (Full 3x12 role-endpoint matrix) | `IMPLEMENTED` |
| **FR-USER-001** | Current Profile Retrieval & NID Masking | `auth.controller.js`, `utils/masking.js` | `GET /api/auth/me` | `test_phase2.js` | `WB-MASK-01` (`maskNationalId` null, `<8` chars, `16` digits) | `IMPLEMENTED` |
| **FR-USER-002** | Update Personal Profile (`fullName`, `phone`, `avatarUrl`) | `auth.controller.js`, `auth.validator.js` | `PATCH /api/auth/me` | *None* | `API-USER-01` (Valid update `200`, duplicate phone `409`, empty body `400`) | `PARTIALLY IMPLEMENTED` (Artisan UI only) |
| **FR-USER-003** | Authenticated Password Change | `auth.controller.js`, `auth.validator.js` | `POST /api/auth/change-password` | *None* | `API-USER-02` (Wrong current `401`, same password `400`, valid `200`) | `PARTIALLY IMPLEMENTED` (No UI) |
| **FR-CAT-001** | Public Active Category Listing & Approved Counts | `category.controller.js` | `GET /api/categories` | `test_phase3.js` | `API-CAT-01` (Verify inactive categories & pending artisans excluded) | `PARTIALLY IMPLEMENTED` (`includeInactive` bug) |
| **FR-CAT-002** | Admin Category Create & Update | `category.controller.js`, `category.validator.js` | `POST /api/categories`, `PATCH /api/categories/:id` | `test_phase3.js` | `BB-CAT-02` (Auto-slug generation & `409` duplicate slug) | `IMPLEMENTED` |
| **FR-CAT-003** | Category Smart Delete / Soft-Deactivation | `category.controller.js` | `DELETE /api/categories/:id` | `test_phase3.js` | `WB-CAT-03` (Branch `_count.artisanProfiles > 0` deactivate vs `0` delete) | `IMPLEMENTED` |
| **FR-ART-001** | Artisan Trade Profile Self-Update | `artisan.controller.js`, `artisan.validator.js` | `GET /api/artisans/me`, `PATCH /api/artisans/me` | `test_phase3.js` | `BB-ART-01` (BVA on `yearsOfExperience` `0..60`, `bio` `10..1000`) | `IMPLEMENTED` |
| **FR-ART-002** | Auto-Reset `REJECTED -> PENDING` on Key Profile Edit | `artisan.controller.js` | `PATCH /api/artisans/me` | *None* | `WB-ART-02` (Update `bio`/`nationalIdNumber` on `REJECTED` artisan -> `PENDING`) | `IMPLEMENTED` |
| **FR-ART-003** | Portfolio Image Upload (`<=5MB`, max 10) & Delete | `upload.middleware.js`, `artisan.controller.js` | `POST` & `DELETE /api/artisans/me/portfolio*` | `test_phase3.js` | `BB-UPL-01` (11th image `400`, `>5MB` `400`, non-image MIME `400`, outsider `403`) | `IMPLEMENTED` |
| **FR-ART-004** | Vocational Certificate Upload (`PENDING` init) | `upload.middleware.js`, `artisan.controller.js` | `POST /api/artisans/me/certificates` | `test_phase3.js` | `BB-UPL-02` (PDF/PNG upload `201`, missing title `400`, invalid `issueYear` `400`) | `IMPLEMENTED` |
| **FR-SEARCH-001** | Public Search Restricted to `APPROVED` Active Artisans | `artisan.controller.js` | `GET /api/artisans`, `GET /api/artisans/:id` | `test_phase3.js` | `BB-SRCH-01` (Verify `PENDING`, `REJECTED`, `isActive:false` hidden/`404`) | `IMPLEMENTED` |
| **FR-SEARCH-002** | Multi-Criteria Search, Filter, Sort, & Pagination | `artisan.controller.js`, `artisan.validator.js` | `GET /api/artisans` | `test_phase3.js` | `BB-SRCH-BVA-02` (`minRating` `0..5`, `limit` `1..50`, all 5 `sortBy` modes) | `IMPLEMENTED` |
| **FR-SEARCH-003** | Public Profile PII Omission (Phone/Email/NID) | `artisan.controller.js` | `GET /api/artisans/:id` | `test_phase3.js`, `test_phase6.js` | `SEC-PII-01` (Assert `phone`, `email` undefined; unapproved certs excluded) | `IMPLEMENTED` |
| **FR-SEARCH-004** | 30 Rwandan Districts Metadata Endpoint | `routes/index.js`, `constants/districts.js` | `GET /api/districts` | `test_phase1.js` (unit only) | `API-META-01` (`GET /api/districts` -> `200`, 30 districts, 5 provinces) | `IMPLEMENTED` |
| **FR-AVAIL-001** | Weekly Recurring Availability Slot Replacement | `availability.controller.js`, `booking.validator.js` | `PUT /api/artisans/me/availability/slots` | *None* | `WB-AVAIL-01` (Same-day overlap `400`, valid replacement `200`) | `IMPLEMENTED` |
| **FR-AVAIL-002** | Date Exclusion Creation & Active-Booking Guard | `availability.controller.js` | `POST` & `DELETE /api/artisans/me/availability/exclusions*` | `test_phase4.js` | `BB-AVAIL-02` (Past date `400`, date with `ACCEPTED` job `409`, valid `201`) | `IMPLEMENTED` |
| **FR-AVAIL-003** | Free-Window & 60-Min Bookable Slot Computation | `availability.controller.js`, `utils/availability.js` | `GET /api/artisans/:id/availability` | `test_phase4.js` | `WB-AVAIL-03` (Unit test all 5 interval-trim/split branches of `computeFreeWindows`) | `IMPLEMENTED` |
| **FR-BOOK-001** | Validated Client Booking Creation (`PENDING`) | `booking.controller.js`, `booking.validator.js` | `POST /api/bookings` | `test_phase4.js` | `BB-BOOK-BVA-01` (Slot boundary `08:00` vs `07:59`, `17:00` vs `17:01`, past Kigali time) | `IMPLEMENTED` |
| **FR-BOOK-002** | Prevent Self-Booking & Non-Client Booking Creation | `booking.routes.js`, `booking.controller.js` | `POST /api/bookings` | `test_phase4.js` | `BB-RBAC-02` (`ARTISAN` & `ADMIN` -> `403`) | `IMPLEMENTED` |
| **FR-BOOK-003** | Server-Computed `agreedPrice` (`HOURLY` vs `FIXED`) & `UNPAID` Init | `booking.controller.js` | `POST /api/bookings` | `test_phase4.js`, `test_phase5.js` | `WB-BOOK-03` (`HOURLY` fractional hours rounding vs `FIXED` constant rate) | `IMPLEMENTED` |
| **FR-BOOK-004** | Transactional Double-Booking Overlap Prevention | `booking.controller.js`, `utils/availability.js` | `POST /api/bookings`, `PATCH /api/bookings/:id/status` | `test_phase1.js`, `test_phase4.js` | `INT-BOOK-04` (6 interval overlap topologies + `Promise.all` concurrency) | `IMPLEMENTED` |
| **FR-BOOK-005** | Artisan Booking Progression (`ACCEPTED -> IN_PROGRESS -> COMPLETED`) | `booking.controller.js` | `PATCH /api/bookings/:id/status` | `test_phase4.js`, `test_phase5.js` | `WB-BOOK-05` (State-transition matrix across all illegal skips & wrong roles) | `IMPLEMENTED` |
| **FR-BOOK-006** | Role-Governed Cancellation & Terminal State Immutability | `booking.controller.js` | `PATCH /api/bookings/:id/status` | `test_phase4.js` | `WB-BOOK-06` (`IN_PROGRESS` cancel: Client/Artisan blocked vs `ADMIN` allowed) | `IMPLEMENTED` |
| **FR-BOOK-007** | Counterpart Phone Privacy Masking Before `ACCEPTED` | `booking.controller.js` | `GET /api/bookings`, `GET /api/bookings/:id` | `test_phase4.js` | `SEC-PII-02` (Verify masking on `/bookings/:id` AND regression test `/bookings/:id/payment` leak) | `IMPLEMENTED` *(Leak on `/payment`)* |
| **FR-BOOK-008** | Guarded Booking Soft-Deletion (`deletedAt`) | `booking.controller.js` | `DELETE /api/bookings/:id` | `test_phase4.js` | `API-BOOK-08` (Block `ACCEPTED`/`IN_PROGRESS`/`PAID` delete; allow `CANCELLED` unpaid) | `PARTIALLY IMPLEMENTED` (No UI) |
| **FR-PAY-001** | Completed-Only Payment Eligibility & Double-Pay Guard | `payment.controller.js` | `POST /api/bookings/:id/payments/initiate` | `test_phase5.js` | `BB-PAY-01` (Attempt on `PENDING`/`ACCEPTED`/`IN_PROGRESS` -> `400`; repeat on `PAID` -> `400`) | `PARTIALLY IMPLEMENTED` (`PaymentModal` bug) |
| **FR-PAY-002** | Telecom Carrier Prefix Validation (`MTN` `078/079`, `Airtel` `072/073`) | `payment.controller.js`, `utils/phone.js` | `POST /api/bookings/:id/payments/initiate` | `test_phase5.js` | `WB-PAY-02` (Full carrier x prefix decision table + tampered `amount` ignored) | `PARTIALLY IMPLEMENTED` (`PaymentModal` bug) |
| **FR-PAY-003** | Deterministic Payment Failure (`...000` / `simulateFailure`) & Retry | `payment.controller.js` | `POST /api/bookings/:id/payments/initiate` | `test_phase5.js` | `INT-PAY-03` (`0788123000` -> `400 FAILED`, retry `0788123456` -> `200 PAID`) | `PARTIALLY IMPLEMENTED` (`PaymentModal` bug) |
| **FR-PAY-004** | Two-Step `CASH` Initiation & Assigned-Artisan Confirmation | `payment.controller.js` | `POST .../initiate`, `POST .../confirm-cash` | `test_phase5.js` | `INT-PAY-04` (Client initiate `PENDING`, outsider/client confirm `403`, artisan confirm `200 PAID`) | `PARTIALLY IMPLEMENTED` (`handleConfirmCash` bug) |
| **FR-PAY-005** | Financial Ledger Deletion Protection (`onDelete: Restrict`) | `schema.prisma` | N/A (ORM / DB Constraint) | *None* | `DB-INT-01` (Attempt Prisma delete on `Booking` with `Payment` -> FK `Restrict` error) | `IMPLEMENTED` |
| **FR-REV-001** | Verified Single Review per `COMPLETED` Booking & Rating Calc | `review.controller.js`, `review.validator.js` | `POST /api/bookings/:id/reviews` | `test_phase5.js` | `BB-REV-BVA-01` (Rating `0/1/5/6`, comment `4/5/1000/1001` chars, duplicate `409`) | `PARTIALLY IMPLEMENTED` (`ReviewModal` bug) |
| **FR-REV-002** | Single Public Artisan Reply to Review | `review.controller.js` | `POST /api/reviews/:id/reply` | `test_phase5.js` | `API-REV-02` (Owner reply `200`, duplicate `409`, hidden review `400`, outsider `403`) | `PARTIALLY IMPLEMENTED` (No UI) |
| **FR-REV-003** | Admin Hide/Unhide Review & Atomic Rating Recalculation | `review.controller.js` | `PATCH /api/reviews/:id/hide`, `GET /api/admin/reviews` | `test_phase5.js`, `test_phase6.js` | `WB-REV-03` (Hide sole review -> `averageRating === 0.0, totalReviews === 0`; unhide restores) | `IMPLEMENTED` |
| **FR-CHAT-001** | Participant-Only Active-Booking Chat, XSS Escape, & 500ms Limit | `message.controller.js`, `message.validator.js` | `POST /api/bookings/:id/messages` | `test_phase5.js` | `WB-CHAT-01` (Rapid `<500ms` double send -> `429`; XSS escape; status gate matrix) | `PARTIALLY IMPLEMENTED` (`BookingChatModal` bug) |
| **FR-CHAT-002** | Chronological Chat Retrieval & Explicit Mark-Read | `message.controller.js` | `GET .../messages`, `PATCH .../messages/read` | `test_phase5.js` | `API-CHAT-02` (`isReadOnly` metadata check + `markMessagesAsRead` clears unread notif) | `PARTIALLY IMPLEMENTED` (`BookingChatModal` bug) |
| **FR-NOTIF-001** | Scoped Event Notifications, Unread Count, & Read Marking | `notification.controller.js` | `GET /api/notifications`, `PATCH .../read*` | `test_phase4.js`, `test_phase5.js` | `API-NOTIF-01` (`PATCH /:id/read` cross-user `403`, `PATCH /read-all` `unreadCount === 0`) | `PARTIALLY IMPLEMENTED` (Artisan `linkUrl` bug) |
| **FR-ADMIN-001** | Platform Stats & Unmasked 16-Digit NID Verification Queue | `admin.controller.js` | `GET /api/admin/stats`, `GET /api/admin/artisans` | `test_phase6.js` | `API-ADM-01` (Verify stats aggregation math & 16-digit unmasked NID for `ADMIN` only) | `PARTIALLY IMPLEMENTED` (4 blank UI card props) |
| **FR-ADMIN-002** | Artisan & Certificate Approve / Reject (`rejectionReason >= 5`) | `admin.controller.js`, `admin.validator.js` | `PATCH /api/admin/artisans/:id/verify`, `PATCH /api/admin/certificates/:id/verify` | `test_phase6.js` | `BB-ADM-BVA-02` (`rejectionReason` `4` chars `400` vs `5` chars `200`; `PENDING` rejected `400`) | `IMPLEMENTED` |
| **FR-ADMIN-003** | User Directory & Suspension with Self-Deactivation Guard | `admin.controller.js` | `GET /api/admin/users`, `PATCH /api/admin/users/:id/status` | `test_phase6.js` | `BB-ADM-03` (Self-deactivate `400`, suspend artisan hides from `/api/artisans`) | `IMPLEMENTED` |

---

## SECTION 12 — FINAL ASSESSMENT

### 12.1 Overall Application Completeness
Umurava is a **well-architected, genuinely functional, domain-authentic university capstone system (~88–90% end-to-end complete; ~97% backend complete)**. Unlike superficial prototypes that stub routes with static arrays, Umurava implements a real normalized **11-model Prisma/SQLite database**, transactional double-booking prevention, localized Rwandan validation (`+250` carrier prefixes, 30 districts, 16-digit National ID masking, integer `RWF` pricing, `Africa/Kigali` `UTC+2` time arithmetic), Multer multipart uploads, RBAC guards, and comprehensive role dashboards.

### 12.2 Summary by Implementation Status
- **Fully Implemented (End-to-End Backend + Frontend):**
  - Client & Artisan registration, login, JWT session persistence, RBAC route protection, and demo quick-login pills.
  - Public artisan directory search, multi-criteria filtering, sorting, pagination, detail view, and PII masking.
  - Artisan trade profile editing, portfolio image upload/deletion (max 10, `<= 5 MB`), certificate submission, weekly availability schedule management, and future date exclusions.
  - Client booking creation, free-slot calculation, `HOURLY` vs `FIXED` server-enforced RWF pricing, ACID double-booking prevention, 6-state booking lifecycle transitions, and phone privacy masking on `/api/bookings*`.
  - Admin KPI analytics, artisan & certificate approval/rejection modals, user suspension/reactivation (with self-lockout protection), category creation/editing/deactivation, and review hide/unhide moderation.
  - 30-second polling notification bell with unread badges and bulk mark-as-read.
- **Partially Implemented (Backend Complete, Frontend UI Defect or Missing View):**
  - **In-App Chat (`BookingChatModal.jsx`), Simulated Payments (`PaymentModal.jsx`), Cash Confirmation (`ArtisanDashboardPage.jsx`), & Client Review Submission (`ReviewModal.jsx`):** Backend controllers work completely, **but** those 4 frontend handlers check `res.data?.success` on an already-unwrapped Axios response (`res.success`), preventing UI state updates/message rendering without manual page reload.
  - **Admin Verification Queue Cards (`AdminDashboardPage.jsx:836,873`):** Approve/Reject works, but 4 display labels reference wrong prop names (`yearsExperience`, `hourlyRate`, `pricingType`, `yearIssued`).
  - **Admin Inactive Categories (`category.routes.js:17`):** Missing optional auth middleware prevents `req.user` from populating on `GET /api/categories?includeInactive=true`.
  - **Backend-Only Endpoints Lacking UI:** `POST /api/auth/change-password`, Client `PATCH /api/auth/me`, `POST /api/reviews/:id/reply`, `GET /api/payments`, and `DELETE /api/bookings/:id`.
  - **Artisan Notification Deep Links:** Chat, payment, and review notifications sent to artisans use `/dashboard?booking=...` (`CLIENT`-only route) instead of `/artisan/dashboard`.
- **Not Implemented (Out of Scope / By Design):**
  - Umurava platform commissions (`0 RWF` fee by design), promotional discounts/coupons, payment refunds (`REFUNDED` enum unused), live MTN/Airtel telecom webhooks, forgot-password/email/SMS verification, user avatar file uploads, CSV/PDF report exports, and WebSockets.

### 12.3 Existing Testing Maturity
- **Maturity Level: Intermediate Ad-Hoc Scripted Verification (Level 2 of 5).**
- **Strengths:** The 6 phase scripts (`test_phase1.js`–`test_phase6.js`) contain ~154 meaningful domain assertions covering RBAC, PII privacy, overlap concurrency, carrier prefixes, XSS escaping, and rating math.
- **Weaknesses:** Zero formal test runner (no Vitest/Jest/JUnit), zero `npm test` automation, zero code-coverage reporting, split execution models (`listen(0)` in Phases 2–3 vs hardcoded `localhost:5000` in Phases 4–6), direct mutation of live `dev.db`, a state-corrupting cleanup bug in `test_phase6.js` (`status: 'PENDING'` rejected with `400`), and zero frontend UI tests.

### 12.4 Important Security and Quality Concerns (Prioritized for QA Report)
1. **[HIGH — Functional UI Defect] Axios Response Unwrapping Mismatch:** `BookingChatModal.jsx`, `PaymentModal.jsx`, `ReviewModal.jsx`, and `handleConfirmCash` check `res.data?.success` instead of `res.success`. **(Ideal Defect #1 to highlight in a Software Testing bug report!)**
2. **[MEDIUM — Privacy Bypass Defect] Counterpart Phone Exposed on `PENDING` Booking Payment Endpoint:** `GET /api/bookings/:id/payment` (`payment.controller.js:394-405`) returns unmasked `client.phone` and `artisan.phone` regardless of booking status, bypassing `sanitizeBookingPhones` (`FR-BOOK-007`).
3. **[MEDIUM — Authorization / Logic Defect] Missing Optional Auth on `GET /api/categories`:** `req.user` is always `undefined` in `getCategories`, making `includeInactive=true` unreachable for `ADMIN`.
4. **[LOW-MEDIUM — Routing Defect] Artisan Notification `linkUrl` Points to Client Route:** `/dashboard?booking=...` triggers `"Access Restricted"` for `ARTISAN` users (`App.jsx:45`).
5. **[LOW — UI Data Binding Defect] Property Name Mismatch in `AdminDashboardPage.jsx`:** Renders `undefined` for `yearsExperience`, `hourlyRate`, `pricingType`, and `yearIssued`.
6. **[LOW — Soft-Delete Consistency] Missing `deletedAt: null` Filter in Secondary Controllers:** `message.controller.js`, `payment.controller.js`, and `review.controller.js` query `booking.findUnique({ where: { id } })` without checking `booking.deletedAt === null`.
7. **[LOW — Security Hardening] File Upload Magic-Byte Validation & Production JWT Secret:** `upload.middleware.js` trusts client `mimetype` headers without magic-byte signature verification, and `.env.example` uses a predictable placeholder secret.

### 12.5 Recommended Next Steps for the Software Testing Coursework
1. **Do NOT Rewrite or Over-Engineer the Application:** The existing backend is rich, realistic, and ideal for university Software Testing coursework—and having 6–7 genuine, reproducible defects (Section 12.4) actually **strengthens** an academic Software Testing report because your test cases can demonstrate real defect discovery!
2. **Finalize the IEEE SRS Using Sections 3, 4, 5, 6, 10, and 11 of This Audit:** Adopt the 40 `FR-*` requirements, the 10 `NFR-*` specifications, the 11-model ER structure, and the RTM directly.
3. **Clarify JUnit vs. Vitest with the Lecturer (Section 9.5):**
   - If JavaScript test frameworks are permitted, set up **Vitest + Supertest + `@vitest/coverage-v8`** in an isolated test configuration pointing at a temporary copy of `dev.db` (`test.db`) so `dev.db` is never corrupted.
   - If **JUnit 5** is strictly required by the rubric, create a standalone Maven folder (`qa-junit/`) using **JUnit 5 (`@ParameterizedTest`, `@CsvSource`) + REST Assured** to execute black-box EP/BVA HTTP tests against `http://localhost:5000/api`, paired with Node unit tests for white-box branch coverage of `phone.js`, `availability.js`, and `masking.js`.
4. **Document Discovered Bugs Formally as IEEE 1044 Defect Reports:** Log the Axios modal unwrapping bug, the `GET /api/bookings/:id/payment` phone privacy leak, the `GET /api/categories?includeInactive=true` middleware bug, the `AdminDashboardPage.jsx` property mismatch, and the `test_phase6.js` cleanup bug as formal QA Defect Reports before deciding whether to apply a controlled bug-fix commit.
