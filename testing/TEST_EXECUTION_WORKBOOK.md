# UMURAVA — SOFTWARE TESTING EXECUTION WORKBOOK

*(Structured directly from the AUCA SENG 8325 Lecturer's Guide: `Testing Procedures and_Execution.pdf`)*

## Document & Student Information

| Item | Information |
| :--- | :--- |
| **Institution** | Adventist University of Central Africa (AUCA), Kigali, Rwanda |
| **Faculty / Department** | Faculty of Information Technology — Department of Software Engineering |
| **Course** | Software Testing Techniques (`SENG 8325`) |
| **Programme / Class** | BSc in Software Engineering — Group E |
| **Student Name(s)** | GAKURU Libenz |
| **Student ID(s)** | `25947` |
| **Project Title** | Umurava — Community Skilled Labor & Artisan Booking System |
| **Software Version / Build** | v1.0 (`testing/seng-8325-group-e`, baseline commit `7e1687c`, 12 Prisma SQLite models, 53 REST endpoints) |
| **Testing Period** | 15–16 December 2026 (Phase 1 Unit, Phase 2 Functional/Integration, Phase 3 System/Non-Functional, Post-Phase 3 Chat/Details Remediation, & Phase 4A Targeted Fixes recorded; formal Phase 4A retesting & Regression `RG-001` pending) |
| **Test Environment** | Isolated workspace `C:\Users\user\Desktop\UMURAVA-SENG8325-GroupE`; Node.js `v22.20.0`, npm `10.9.3`, Windows OS; `.env.test` (`NODE_ENV=test`, `PORT=5002`, `seng8325_test.db`) |
| **Lecturer / Supervisor** | *[As listed in AUCA SENG 8325 course register]* |

---

## 1. Unit Test Execution Record (Phase 1 — Executed 15 December 2026)

Executed via `npm run test:unit` (`node --env-file=.env.test --test tests/unit/*.test.js`) with **zero Prisma imports and zero database connections initialized**.

| Test ID | Unit / Component | Input / Condition | Expected Result | Actual Result | Status | Evidence / Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UT-ENV-01` | `tests/helpers/testDbGuard.js` | Active `.env.test` vs 6 unsafe env configs (`dev.db`, `seng8325_dev.db`, ports `5000`/`5001`, non-test `NODE_ENV`) | Active `.env.test` returns `{ safe: true }`; all unsafe configs throw `SAFETY ABORT` | 6/6 tests passed; fail-closed guard verified | **`PASS`** | `EV-UNIT-01` |
| `UT-001` | `src/utils/phone.js` (`normalizeRwandaPhone`, `isValidRwandaPhone`) | Valid `078/079/072/073` (local, `+250`, `250`, bare, punctuated) vs invalid prefixes, 8/10-digit bounds, `null`/non-string | Valid normalized to `+2507XXXXXXXX`; invalid returns `null` / `false` | 5/5 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-002` | `src/utils/date.js` (`timesOverlap`, `compareTimeStrings`) | 6 overlapping interval topologies (incl. 1-min overlap) vs adjacent touching & disjoint pairs | Overlaps return `true`; adjacent & disjoint return `false` | 3/3 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-003` | `src/utils/phone.js` (`getRwandaPhoneCarrier`, `isValidMtnPhone`, `isValidAirtelPhone`) | `078/079` (MTN), `072/073` (AIRTEL), invalid prefix/`null` | Exact `'MTN'` / `'AIRTEL'` / `null` classification | 3/3 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-004` | `src/utils/availability.js` (`timeToMinutes`, `minutesToTime`, `computeFreeWindows`, `generateBookableSlots`) | All 5 interval subtraction topologies (none, engulf, left-trim, right-trim, interior split), unsorted multi-bookings, `60`m/`30`m/undersized slots | Exact sorted remaining free windows and start-time slots | 10/10 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-005` | `src/utils/date.js` & `src/utils/bookingNumber.js` | UTC→CAT (`Africa/Kigali`) formatting, `HH:mm` boundaries (`00:00`, `23:59`, `24:00`, `12:60`), `UMR-YYYY-...` generation | Correct UTC+2 output, strict boundary validation, unique `UMR-` format | 5/5 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-006` | `src/utils/masking.js` (`maskNationalId`, `sanitizePublicArtisan`) | 16-digit NID, 15/17-digit, `null`; full artisan with PII & missing `user` | `1199*********678` for 16-digit, `****************` for non-16, all PII stripped publicly | 6/6 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-007` | `src/constants/{districts,enums}.js`, `src/utils/{appError,response}.js` | 5 provinces / 30 districts, case/trim/invalid checks, 7 enum maps, `AppError`, `successResponse`/`errorResponse` | 30 unique districts, exact enum maps, valid `AppError` & JSON envelopes | 5/5 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-008a` | `src/validators/auth.validator.js` (`registerSchema`, `loginSchema`, `updateProfileSchema`, `changePasswordSchema`) | Valid CLIENT/ARTISAN, blocked `ADMIN`, password `7/8`/no-digit/no-letter, missing artisan fields, NID `15/16/17`, profile & password change | Valid inputs pass & transform; all invalid inputs rejected | 9/9 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-008b` | `src/validators/auth.validator.js` (`registerSchema.email` whitespace trimming) | Valid CLIENT payload with `email: "  Aline.Test@Example.RW  "` | Leading/trailing whitespace trimmed before `.email()` format check (`success: true`) | **FAILED:** `res.success === false` (`ZodError: Invalid email address format`) because `.email()` precedes `.trim()` at lines 15–16 | **`FAIL`** | `EV-UNIT-01` / **`DEF-009`** |
| `UT-009` | `src/validators/artisan.validator.js` | `minRating` `-0.1/0/5/5.1`, `limit` `0/1/50/51`, `yearsOfExperience` `-1/0/50/51`, `issueYear` `1969/1970/2026/2027` | Exact boundary acceptance/rejection and defaults | 3/3 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-010` | `src/validators/booking.validator.js` | Booking aliases, `startTime >= endTime`, status enum, pagination `100/101`, weekly slots, date exclusions | Valid payloads pass; reversed times, `PENDING` status, invalid slots rejected | 3/3 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-011` | `src/validators/{payment,review,message,category,admin}.validator.js` | Payment methods, rating `0/1/5/6/4.5`, comment `4/5/500/501`, message `""`/`1001`, category slug, admin `REJECTED` reason `4/5` chars & `PENDING` | Exact enforcement across all 5 validator files | 5/5 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| `UT-012` | `src/middleware/{role,validate,error}.middleware.js` | RBAC `401`/`403`/`next()`, `validateRequest` body/query, `404` handler, `errorHandler` (`ZodError`, `AppError`, `500`) | Exact HTTP status codes & uniform JSON error envelopes; zero Prisma imports | 9/9 tests passed | **`PASS`** | `EV-UNIT-01`, `EV-COV-UNIT-01` |

**Automated `node:test` Tally (Phase 1 Unit Suite):** `73` total tests across `31` sub-suites (`8` test files) → **`72` Passed, `1` Failed (`DEF-009`), `0` Skipped, `0` Cancelled** (`98.63%` pass rate = `72 ÷ 73 × 100`).

---

## 2. White-Box Coverage Record (Phase 1 — Measured via Node.js v22 V8 Coverage)

Formula: `Coverage (%) = (Covered ÷ Total) × 100`. Measured directly from `npm run test:coverage` (`EV-COV-UNIT-01-coverage-report.txt`) and `EV-COV-UNIT-01.lcov` across all **20 independently testable backend modules**. *(Note: Node.js V8 coverage natively measures **Lines**, **Branches**, and **Functions**; Condition and Selected-Path percentages are not separately instrumented by V8 and are therefore not fabricated.)*

| Unit (`backend/src/...`) | Lines (`Covered / Total`) | Line % | Branches (`Covered / Total`) | Branch % | Functions (`Covered / Total`) | Function % | Uncovered Items & Technical Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `constants/districts.js` | `71 / 71` | `100.00%` | `6 / 6` | `100.00%` | `2 / 2` | `100.00%` | None |
| `constants/enums.js` | `53 / 53` | `100.00%` | `1 / 1` | `100.00%` | `0 / 0` | `100.00%` | None (pure constant object exports) |
| `middleware/error.middleware.js` | `48 / 73` | `65.75%` | `12 / 14` | `85.71%` | `3 / 3` | `100.00%` | **Lines 35–59 (`Prisma.PrismaClientKnownRequestError` handling for `P2002`, `P2025`, `P2003`)**: Intentionally deferred to Phase 2 Integration Testing so pure unit tests import zero Prisma modules or DB connections. |
| `middleware/role.middleware.js` | `28 / 28` | `100.00%` | `6 / 6` | `100.00%` | `2 / 2` | `100.00%` | None |
| `middleware/validate.middleware.js` | `18 / 18` | `100.00%` | `4 / 4` | `100.00%` | `2 / 2` | `100.00%` | None |
| `utils/appError.js` | `7 / 7` | `100.00%` | `2 / 2` | `100.00%` | `1 / 1` | `100.00%` | None |
| `utils/availability.js` | `90 / 90` | `100.00%` | `20 / 20` | `100.00%` | `10 / 10` | `100.00%` | None (all 5 interval subtraction branches covered) |
| `utils/bookingNumber.js` | `11 / 11` | `100.00%` | `2 / 2` | `100.00%` | `1 / 1` | `100.00%` | None |
| `utils/date.js` | `61 / 61` | `100.00%` | `9 / 9` | `100.00%` | `4 / 4` | `100.00%` | None |
| `utils/masking.js` | `52 / 52` | `100.00%` | `11 / 11` | `100.00%` | `2 / 2` | `100.00%` | None |
| `utils/phone.js` | `54 / 55` | `98.18%` | `17 / 18` | `94.44%` | `5 / 5` | `100.00%` | **Line 46 (`return null;` in `getRwandaPhoneCarrier`)**: Unreachable defensive dead code — `RW_PHONE_REGEX` (`7[2389]\d{7}`) guarantees every non-null `normalized` phone starts with `'78'`, `'79'`, `'72'`, or `'73'`. |
| `utils/response.js` | `21 / 21` | `100.00%` | `4 / 4` | `100.00%` | `2 / 2` | `100.00%` | None |
| `validators/admin.validator.js` | `59 / 59` | `100.00%` | `7 / 7` | `100.00%` | `2 / 2` | `100.00%` | None |
| `validators/artisan.validator.js` | `67 / 67` | `100.00%` | `5 / 5` | `100.00%` | `2 / 2` | `100.00%` | None |
| `validators/auth.validator.js` | `161 / 167` | `96.41%` | `18 / 19` | `94.74%` | `8 / 8` | `100.00%` | **Lines 99–104 (`if (data.startingPrice === undefined \|\| data.startingPrice < 0)` inside `.superRefine`)**: Unreachable defensive dead code — lines 61–66 already enforce `.min(0).optional().default(0)` before `.superRefine()` executes. |
| `validators/booking.validator.js` | `90 / 90` | `100.00%` | `8 / 8` | `100.00%` | `5 / 5` | `100.00%` | None |
| `validators/category.validator.js` | `26 / 26` | `100.00%` | `1 / 1` | `100.00%` | `0 / 0` | `100.00%` | None (schema object definitions) |
| `validators/message.validator.js` | `14 / 14` | `100.00%` | `1 / 1` | `100.00%` | `0 / 0` | `100.00%` | None |
| `validators/payment.validator.js` | `14 / 14` | `100.00%` | `1 / 1` | `100.00%` | `0 / 0` | `100.00%` | None |
| `validators/review.validator.js` | `32 / 32` | `100.00%` | `1 / 1` | `100.00%` | `0 / 0` | `100.00%` | None |
| **TOTAL (20 Pure Modules)** | **`977 / 1,009`** | **`96.83%`** | **`136 / 140`** | **`97.14%`** | **`51 / 51`** | **`100.00%`** | **17/20 modules at 100.00% across all metrics; 3 modules explained above.** |

---

## 3. Functional Execution Worksheet (Phase 2A — Executed 16 December 2026)

Executed via `npm run test:functional` (`node --env-file=.env.test --test --test-concurrency=1 tests/functional/*.test.js`) against an ephemeral HTTP server (`127.0.0.1:0`) bound exclusively to `seng8325_test.db` with scoped synthetic data cleanup.

| Test ID | Requirement ID | Scenario / Condition | Expected Result | Actual Result | Status | Evidence / Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FT-001` | `FR-AUTH-001..004` | Valid CLIENT & ARTISAN registration, bcrypt hash, duplicate email/cross-format phone, weak password, invalid phone, `ADMIN` block | Valid `201`; duplicate `409`; weak/bad/`ADMIN` `400` | 4/4 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-002` | `FR-AUTH-005/006/008`, `FR-USER-001` | Valid/invalid login, deactivated account block, missing/invalid JWT, CLIENT/ARTISAN/ADMIN RBAC matrix | Active `200`; bad creds `401`; disabled `403`; unauth `401`; cross-role `403` | 3/3 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-003` | `FR-SEARCH-001..004` | Public search filters, pending artisan exclusion (`404` on `:id`), PII suppression, 30 Rwandan districts metadata | Approved matches only; PII absent; invalid district `400`; 30 districts | 3/3 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-004` | `FR-ART-001..004` | `REJECTED → PENDING` auto-reset on bio edit; PNG portfolio & PDF cert upload, owner/outsider delete, invalid MIME & `>5 MB` rejection | Profile resets to `PENDING`; valid uploads `201`; invalid MIME/size `400`; outsider `403` | 2/3 passed; **1 FAILED:** `PATCH /api/artisans/me` left rejected artisan in `"REJECTED"` | **`FAIL`** | `EV-FUNC-01` / **`DEF-011`** |
| `FT-005` | `FR-AVAIL-001..003`, `FR-BOOK-004` | Future/duplicate/past date exclusions, overlapping weekly slots rejection, booking on excluded/past/outside/overlap/adjacent slots | Past exclusion & overlapping weekly slots `400`; overlap booking `409`; adjacent `201` | 3/5 passed; **2 FAILED:** past date exclusion returned `201` (`DEF-012`) & overlapping weekly slots returned `200` (`DEF-010`). Booking conflict `409` & adjacent `201` passed | **`FAIL`** | `EV-FUNC-01` / **`DEF-010`**, **`DEF-012`** |
| `FT-006` | `FR-BOOK-001..008` | FIXED/HOURLY pricing, artisan create block (`403`), phone masking, lifecycle transitions, illegal skips, terminal immutability, soft-delete | Exact server pricing, masking, role-specific transitions, terminal `400`, soft-delete `404` | 3/3 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-007` | `FR-PAY-001..004` | Premature pay block, carrier mismatch, `...000` failure simulation, tampered `amount: 1`, double-pay block, two-step `CASH`, `/api/payments` | Invalid/double-pay `400`; valid `200 PAID` with server `agreedPrice`; cash artisan-only | 3/3 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-008` | `FR-CHAT-001/002` | Chat blocked `PENDING` & `COMPLETED`, outsider `403`, `ADMIN` read-only (`200` GET / `403` POST), XSS escaping, mark-read | Exact state/role gating; `&lt;script&gt;` stored escaped; mark-read `200` | 1/1 automated test (+ post-`COMPLETED` check) passed | **`PASS`** | `EV-FUNC-01` |
| `FT-009` | `FR-REV-001..003` | Review blocked before `COMPLETED`, valid 5-star review, duplicate blocked, artisan single reply, admin hide (`0.0 / 0`) & unhide (`5.0 / 1`) | Premature/duplicate `400`; valid `201`; zero-division safe recalculation | 2/2 automated tests passed | **`PASS`** | `EV-FUNC-01` |
| `FT-010` | `FR-ADMIN-001..003`, `FR-CAT-002/003` | Non-admin `403`, stats, unmasked 16-digit NID queue, reject reason BVA (`4` vs `5`), approve artisan/cert, self-suspend `400`, smart category delete | All admin RBAC, NID visibility, reason bounds, suspension, & category rules enforced | 5/5 automated tests passed | **`PASS`** | `EV-FUNC-01` |

**Automated `node:test` Tally (Phase 2A Functional Suite):** `32` total tests across `15` sub-suites (`5` files) → **`29` Passed, `3` Failed (`DEF-010`, `DEF-011`, `DEF-012`), `0` Skipped, `0` Blocked** (`90.63%` pass rate = `29 ÷ 32 × 100`).

---

## 4. Integration Execution Worksheet (Guide Sec. 6.3 — Phase 2B Executed 16 December 2026)

Executed via `npm run test:integration` (`node --env-file=.env.test --test --test-concurrency=1 tests/integration/*.test.js`) against an ephemeral HTTP server (`127.0.0.1:0`) and Prisma ORM bound to `seng8325_test.db`.

| Test ID | Components / Interface | Interaction Tested | Test Data | Expected Interaction | Actual Interaction | Status | Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `IT-001` | JWT → `authenticate` → `authorize` → Controller → SQLite `User` | Profile persistence (`PATCH /auth/me`), password rotation (`POST /auth/change-password`), & mid-session JWT revocation after admin deactivation | Synthetic client updates, wrong (`400`) & valid (`200`) password rotation, unexpired JWT of suspended user | Updates persist; old password fails (`401`); suspended JWT immediately returns `403` | 2/2 integration tests passed cleanly (`EV-INT-01`) | **`PASS`** | None |
| `IT-002` | Booking routes → `$transaction` → SQLite → Notifications & `errorHandler` | Concurrent `Promise.all` overlapping bookings, notification lifecycle (`GET`, cross-user `404`, single & bulk `read-all`), & real Prisma `P2002`/`P2025`/`P2003` error mapping | Simultaneous overlapping `POST /api/bookings`; real Prisma duplicate email (`P2002`), missing category update (`P2025`), invalid FK (`P2003`) | Exactly `[201, 409]`; notifications consistent; `errorHandler` returns `409`, `404`, `400` | 2/2 integration tests passed cleanly (`EV-INT-01`) — exercising `error.middleware.js` lines 35–59 without touching pure unit tests | **`PASS`** | None |
| `IT-003` | Payment/Booking/Category routes → Prisma (`onDelete: Restrict`) & Security/Consistency Checks | `IT-003a`: Paid booking FK `Restrict`; `IT-003b`: `PENDING` payment phone masking; `IT-003c`: Admin `?includeInactive=true`; `IT-003d`: Soft-deleted booking `/payment` access | Completed booking hard-delete attempt; `PENDING` booking `/payment` GET; deactivated category + Admin JWT; soft-deleted booking `/payment` GET | `P2003` on paid delete; artisan phone `null` on pending; inactive category visible to Admin; `404` on soft-deleted secondary route | `IT-003a` **PASSED** (`P2003`); **`IT-003b/c/d` FAILED** (`EV-INT-01`) — confirmed `DEF-002` (`"+250790066321"` leaked), `DEF-003` (inactive category omitted), and `DEF-006` (HTTP `200` returned) | **`FAIL`** | **`DEF-002`**, **`DEF-003`**, **`DEF-006`** |

**Automated `node:test` Tally (Phase 2B Integration Suite):** `8` total tests across `4` sub-suites (`1` file) → **`5` Passed, `3` Failed (`DEF-002`, `DEF-003`, `DEF-006`), `0` Skipped, `0` Blocked** (`62.50%` pass rate = `5 ÷ 8 × 100`).

---

## 5. System & Non-Functional Execution Worksheets (Phase 3 — Executed 16 December 2026)

### 5.1 Overall System Execution Worksheet (Phase 3A — Browser E2E on `http://localhost:5174`)

| Test ID | Requirement / Quality Area | Scenario | Environment / Data | Expected Result | Actual Result | Status | Evidence / Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ST-001` | End-to-End Client & Artisan Journey (`FR-AUTH-001`, `FR-SEARCH-001/003`, `FR-BOOK-001..005`, `FR-CHAT-001`, `FR-PAY-001`, `FR-REV-001`, `FR-NOTIF-001`, `FR-USER-002/003`) | Client registers, searches `Gasabo`, books Jean-Luc (`#UMR-2026-LKM2DOX`, `30,000` RWF); Artisan accepts, sends chat, starts & completes; Client pays MTN MoMo & leaves 5★ review; Artisan clicks notification | `http://localhost:5174` → `http://localhost:5001` (`seng8325_dev.db`), Chromium WebView `1280×800`; `st001.e2e.client@test.umurava.rw` & `jeanluc.habimana@umurava.rw` | Full UI/API/DB workflow succeeds with accurate modal updates, working notification route, and client profile controls | Registration, search privacy, booking, status updates, and SQLite persistence (`COMPLETED`, `PAID`, `5★`, `1` msg) **PASSED**; **FAILED in UI**: Chat, Payment, & Review modals failed to update/close after HTTP `200`/`201` (`DEF-001`), Artisan notification hit `"Access Restricted"` on `/dashboard` (`DEF-005`), and Client Edit Profile / Change Password UI absent (`DEF-007`) | **`FAIL`** | `EV-ST001-01`..`09` / **`DEF-001`**, **`DEF-005`**, **`DEF-007`** |
| `ST-002` | End-to-End Admin Verification & Public Discovery (`FR-AUTH-002`, `FR-ADMIN-001/002`, `FR-SEARCH-001`) | Artisan registers (`PENDING`, hidden publicly); Admin opens Verification Queue, reviews unmasked NID (`1199550012345678`) & details, approves; Guest/User searches `Kicukiro` | `http://localhost:5174` → `http://localhost:5001` (`seng8325_dev.db`), `1280×800`; `st002.e2e.welder@test.umurava.rw` (`4` yrs, `18,000` RWF `HOURLY`) & `admin@umurava.rw` | Pending hidden; Admin sees full profile metadata & NID; approval makes artisan discoverable on `/search` | Pre-approval hiding, unmasked NID, Admin approval (`200`), and post-approval public discovery (`4 yrs exp`, `18,000 RWF / hr`) **PASSED**; **FAILED in UI**: Admin Verification Queue card displayed blank `"Experience & Rate: yrs • RWF /"` (`DEF-004`) | **`FAIL`** | `EV-ST002-01`..`04` / **`DEF-004`** |

### 5.2 Non-Functional Execution Worksheet (Phase 3B — `NFT-001` & `NFT-002`)

**Measured Machine, Browser, & Workload Conditions:**
- **Workstation:** `Windows_NT 10.0.19045 (x64)`, Intel Core i5-6200U @ `2.30 GHz` (`4` logical cores), `23.88 GB` RAM, Node.js `v22.20.0`, SQLite (`seng8325_dev.db` & `seng8325_test.db`).
- **Browser Environment:** Built-in Chromium WebView browser (`1280×800` desktop and `360×800` mobile viewports; note: `navigator.userAgent` was restricted inside the isolated WebView worker).
- **Measurement Method:** Node.js `perf_hooks.performance.now()` timing `1` warmup + `30` sequential HTTP requests per endpoint plus a `20`-request concurrent `Promise.all` burst against live `http://localhost:5001` (`npm run test:nonfunctional`, `EV-NFT-01` & `EV-NFT-02`).

| Test ID | Quality Area | Conditions / Checks Executed | Expected Target / Criterion | Actual Measured Result | Status | Evidence / Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `NFT-001` | **Security** (`NFR-SEC-001`, `FR-BOOK-007`) | Helmet headers (`nosniff`, `SAMEORIGIN`, `CSP`, no `X-Powered-By`), CORS whitelist (`5174` vs `evil-origin`), JWT (`missing`/`malformed`/`tampered`/`expired` → `401`), RBAC (`403`), public PII suppression, & `PENDING` booking `/payment` PII check | All controls enforced; zero unauthorized access or personal phone leakage | Headers, CORS, JWT (`401`), RBAC (`403`), & public search PII redaction **PASSED** (`2/3`); **FAILED** on `GET /api/bookings/:id/payment` exposing personal phone `"+250790073390"` on `PENDING` booking (**High-Priority PII defect `DEF-002`**) | **`FAIL`** | `EV-NFT-01` / **`DEF-002`** |
| `NFT-002` (a) | **Performance** (`NFR-PERF-001`, `NFR-AVAIL-001`) | Live `http://localhost:5001` sequential `30×` & concurrent `20×` workloads (`EV-NFT-02`) | Health `p95 < 50 ms`; standard reads `p95 < 500 ms`; concurrent reads `p95 < 2,000 ms`; `100%` HTTP `200` | • `GET /api/health` (`30×`): min `3.51`, avg `6.22`, p50 `5.04`, **`p95 10.30 ms`**, max `13.98 ms`<br>• `GET /api/districts` (`30×`): min `3.31`, avg `5.08`, p50 `4.30`, **`p95 8.53 ms`**, max `9.61 ms`<br>• `GET /api/categories` (`30×`): min `7.49`, avg `10.61`, p50 `10.71`, **`p95 17.00 ms`**, max `17.36 ms`<br>• `GET /api/artisans?limit=10` (`30×`): min `12.84`, avg `17.05`, p50 `16.54`, **`p95 21.50 ms`**, max `26.35 ms`<br>• `GET /api/artisans?limit=10` (`20×` concurrent): wall `271.14 ms`, `100%` `200`, min `49.99`, avg `190.58`, **`p95 242.06 ms`**, max `251.99 ms` | **`PASS`** | `EV-NFT-01`, `EV-NFT-02` |
| `NFT-002` (b) | **Reliability** (`NFR-REL-001`) | `50` consecutive repeated requests to `GET /api/categories` + malformed JSON body to `POST /api/auth/login` | `0` 5xx errors, identical counts across `50` runs, graceful `400` on malformed JSON, server remains healthy | `50/50` HTTP `200` with constant category count; malformed JSON returned HTTP `400`; immediate `/api/health` returned `200` | **`PASS`** | `EV-NFT-01` |
| `NFT-002` (c) | **Data Integrity** (`NFR-INT-001`) | Cross-layer UI → API → SQLite persistence audit of `ST-001` (`UMR-2026-LKM2DOX`) & `ST-002` (`Synthetic E2E Welder`) + FK `Restrict` (`IT-003a`) | Exact values persisted consistently across Booking, Payment, Review, Message, & ArtisanProfile | `UMR-2026-LKM2DOX`: `COMPLETED`, `agreedPrice: 30000`, `PAID` (`30000` RWF), `5★` review (`averageRating: 5, totalReviews: 1`), `1` message; Welder: `APPROVED`, `4` yrs, `18000` `HOURLY`; FK `P2003` enforced | **`PASS`** | `EV-NFT-01`, `EV-INT-01` |
| `NFT-002` (d) | **Recovery** (`NFR-REL-001`) | Simulated payment failure (`0788123000` → `400 FAILED`) followed by valid retry (`0788123456`) + server recovery after malformed JSON | Failure recorded cleanly (`FAILED`); valid retry transitions to `PAID` & clears `failureReason` without corrupting booking | `0788123000` → `400` (`Payment.status === "FAILED"`); retry `0788123456` → `200` (`Payment.status === "PAID"`, `failureReason === null`) | **`PASS`** | `EV-NFT-01` |
| `NFT-002` (e) | **Compatibility** (`NFR-COMP-001`) | Chromium WebView browser at Desktop (`1280×800`) and Mobile (`360×800`) on `/` and `/search` | Renders cleanly with zero horizontal overflow (`width <= 360px`) | Desktop & Mobile rendered cleanly; at `360×800`, `boundingBox.width = 352 <= 360`, `overflowingMainChildren = []` (`0` overflow) | **`PASS`** | `EV-ST001-01`, `EV-NFT002-01`, `EV-NFT002-02` |
| `NFT-002` (f) | **Usability & Accessibility** (`NFR-USA-001`, `NFR-ACC-001`) | End-to-end UI clarity, modal feedback, role navigation, & DOM ARIA audit (`role="dialog"`, `aria-modal="true"`) across Chat, Payment & Review modals | Clear post-submit UI feedback, valid role links, accessible modal dialogs | Navigation & registration validation clear, **BUT FAILED** due to broken modal updates (`DEF-001`), blank Admin card fields (`DEF-004`), broken Artisan notification link (`DEF-005`), missing Client profile UI (`DEF-007`), and `0` `role="dialog"` / `aria-modal="true"` on all 3 modals (`DEF-013`) | **`FAIL`** | `EV-ST001-02/05/07/08/09`, `EV-ST002-02` / **`DEF-001`**, **`DEF-004`**, **`DEF-005`**, **`DEF-007`**, **`DEF-013`** |

**Automated `node:test` Tally (Phase 3B Non-Functional Suite):** `5` automated tests (`3` suites, `1` file) → **`4` Passed, `1` Failed (`DEF-002` PII exposure), `0` Skipped**. Overall `NFT-002` Catalogue status is **`FAIL`** because Usability & Accessibility sub-criteria failed despite Performance, Reliability, Data Integrity, Recovery, and Compatibility passing.

---

## 6. Retesting & Regression Execution Record (`RG-001` Remains `NOT RUN`)

### 6.1 Targeted Post-Phase 3 & Phase 4A Remediation / Retesting Log (16 December 2026)

| Remediation / Retest Item | Defect / Scope | Code Change Implemented | Verification / Retest Executed | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `RT-001` | `DEF-001` (Chat portion only) | `frontend/src/components/BookingChatModal.jsx` (`res?.success`, `res.data`, `err?.message`) | Live browser verification (`aline.mutesi@gmail.com` & `divine.uwase@umurava.rw` on `#UMR-2026-7H5BNC8`, plus `COMPLETED` read-only `#UMR-2026-LKM2DOX`); `FT-008` `1/1 PASS`, `FT-009` `2/2 PASS`; `FT-007` `2/3 PASS` *(subtest 1 hit HTTP `429` due to `< 500 ms` spacing after `FT-008` — requires spaced rerun in `RG-001`)* | **Retested Locally (Chat PASS; Other `DEF-001` modals pending)** | `EV-UI-10` |
| `RT-002` | `DEF-014` (`X` icon crash on Client Details) | `frontend/src/pages/ClientDashboardPage.jsx` (`L22`: imported `X` from `lucide-react`) | Live browser verification (`aline.mutesi@gmail.com` → `Details` → `Open Chat`; `0` console errors) | **Retested Locally (PASS)** | `EV-UI-09` |
| `RT-003` | `DEF-015` (`CANCELLED` booking chat mismatch) | `ClientDashboardPage.jsx` (`L368, L524`) & `ArtisanDashboardPage.jsx` (`L820`) restricted to `ACCEPTED`/`IN_PROGRESS`/`COMPLETED` per `FR-CHAT-001`, `FR-CHAT-002`, `BR-13` | Isolated `seng8325_test.db` API check confirmed `CANCELLED` `GET` & `POST /messages` return HTTP `400`; UI buttons aligned | **Retested Locally (PASS)** | Frontend build `0` errors + `seng8325_test.db` check |
| `RT-004` | `DEF-001` (Remaining: PaymentModal, ReviewModal, Cash Confirm) | Phase 4A edits to `PaymentModal.jsx`, `ReviewModal.jsx`, `ArtisanDashboardPage.jsx` (`handleConfirmCash`) | Static grep (`0` hits) & in-memory `esbuild` JSX parse (`3/3 OK`); **no live browser or DB-backed retest yet** | **Fixed in Code — PENDING Formal Retest** | Awaits formal retest & `RG-001` |
| `RT-005` | `DEF-002` (Pending booking phone leak) | Phase 4A edit to `backend/src/controllers/payment.controller.js` (`getBookingPayment` phone masking for pre-`ACCEPTED` non-admin callers) | `node --check` (`exit=0`) & static contract check vs `IT-003b`; **no DB-backed retest yet** | **Fixed in Code — PENDING Formal Retest** | Awaits `IT-003b` / `NFT-001` retest & `RG-001` |
| `RT-006` | `JWT_SECRET` Hardening (Public Repo Security) | Phase 4A new `backend/src/config/jwt.js` (`getJwtSecret()`), updated `auth.controller.js`, `auth.middleware.js`, `server.js` | `node --check` (`4/4 OK`), pure in-memory `getJwtSecret()` unit check (`5/5 PASS`), `0` hardcoded fallback hits | **Fixed in Code — PENDING Formal Retest** | Awaits full auth integration retest & `RG-001` |

### 6.2 Formal Regression Execution Record (`RG-001`)

| Regression ID | Change / Defect Ref | Selected Test ID | Reason Selected | Baseline Result | Current Result | Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `RG-001` | `DEF-001`, `DEF-002`, `DEF-014`, `DEF-015`, `JWT_SECRET` & remaining fixes | Failed cases + full unit/functional/integration/system/non-functional suites | Verify defect fixes (retest) and zero regressions on passing workflows | `NOT RUN` | — | **`NOT RUN`** | Strictly not yet executed; awaits formal Phase 4 regression authorization |

---

## 7. Confirmed Defect Report Forms (Guide p. 10)

> **Consolidated Defect Status Summary (`DEF-001`–`DEF-015`, Through Phase 4A):**
>
> | Defect ID | Classification | Severity / Priority | SRS Ref(s) | Current Status |
> | :--- | :--- | :--- | :--- | :--- |
> | `DEF-001` | Normative SRS Violation | **Critical / High** | `FR-PAY-001..004`, `FR-REV-001`, `FR-CHAT-001..002`, `NFR-USA-001` | **Partially Retested / Fixed in Code — Pending Formal Retest** *(Chat retested locally `EV-UI-10`; Payment/Review/Cash fixed in Phase 4A, pending retest)* |
> | `DEF-002` | Normative SRS Violation (PII) | **Major / High** | `FR-BOOK-007`, `NFR-SEC-001` | **Fixed in Code (Phase 4A) — Pending Formal Retest** |
> | `DEF-003` | Normative SRS Violation | Moderate / Medium | `FR-CAT-001` | **Open** |
> | `DEF-004` | Normative SRS Violation | Moderate / Medium | `FR-ADMIN-001`, `NFR-USA-001` | **Open** |
> | `DEF-005` | Normative SRS Violation | Moderate / Medium | `FR-NOTIF-001`, `NFR-USA-001` | **Open** |
> | `DEF-006` | Normative SRS Violation | Minor / Low | `FR-BOOK-008` | **Open** |
> | `DEF-007` | UI Feature Gap (Partial SRS Impl.) | Minor / Low | `FR-USER-002`, `FR-USER-003` | **Open** |
> | `DEF-008` | Suspected Legacy Test-Script Defect | Minor / Low | Legacy `test_phase6.js` | **Suspected / Not Executed** |
> | `DEF-009` | Implementation / Validation-Usability | Minor / Low | `FR-AUTH-001` *(non-normative trim order)* | **Open** |
> | `DEF-010` | Normative SRS Violation | Moderate / Medium | `FR-AVAIL-001` | **Open** |
> | `DEF-011` | Normative SRS Violation | Moderate / Medium | `FR-ART-002` | **Open** |
> | `DEF-012` | Normative SRS Violation | Minor / Low | `FR-AVAIL-002` | **Open** |
> | `DEF-013` | Accessibility / Usability Observation | Minor / Low | `NFR-ACC-001` *(limited to modal `role="dialog"`/`aria-modal` only — not a full WCAG audit)* | **Open** |
> | `DEF-014` | Normative Runtime Crash Defect | **Major / High** | `FR-BOOK-007`, `NFR-REL-001`, `NFR-USA-001` | **Retested Locally (PASS; `EV-UI-09`) — Pending `RG-001`** |
> | `DEF-015` | Normative SRS UI Alignment Defect | Minor / Medium | `FR-CHAT-001`, `FR-CHAT-002`, `BR-13` | **Retested Locally (PASS) — Pending `RG-001`** |

### Confirmed Defect `DEF-009` *(Phase 1 Unit — Implementation / Validation-Usability Defect, Preserved)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-009` — Registration Zod schema rejects whitespace-padded email addresses because `.email()` executes before `.trim()` |
| **Classification (SRS Check)** | **Confirmed Implementation / Validation-Usability Defect** (not a normative violation of `FR-AUTH-001`, which does not explicitly mandate email trimming, but `.trim()` at `auth.validator.js:16` is unreachable/dead after `.email()` at line 15) |
| **Date reported / reporter** | 15 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (Umurava v1.0) |
| **Environment** | Windows OS, Node.js `v22.20.0`, `NODE_ENV=test` (`.env.test`), `backend/src/validators/auth.validator.js` |
| **Related test case ID** | `UT-008b` (`backend/tests/unit/validators-auth-artisan.test.js`) |
| **Preconditions** | `registerSchema` imported from `backend/src/validators/auth.validator.js` |
| **Steps to reproduce** | 1. Run `npm run test:unit` in `backend/`.<br>2. Observe `UT-008b` calling `registerSchema.safeParse({ email: "  Aline.Test@Example.RW  ", ... })`. |
| **Expected result** | Leading and trailing whitespace is trimmed by the declared `.trim()` transform before format validation, normalizing to `"aline.test@example.rw"`. |
| **Actual result** | Validation fails with `ZodError: Invalid email address format` (`path: ["email"]`) because `.email()` runs before `.trim()`. |
| **Severity and priority** | Severity: **Minor** / Priority: **Low** |
| **Evidence location** | `testing/evidence/EV-UNIT-01-execution-log.txt` (`EV-UNIT-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / fix reference** | Pending approval (no automatic fixes in Phases 1–3) |
| **Retest / Regression result** | Pending |

### Confirmed Defect `DEF-002` *(Phase 2B Integration & Phase 3B Security — Confirmed Normative SRS Violation)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-002` — `GET /api/bookings/:id/payment` leaks unmasked counterpart phone numbers on `PENDING` bookings |
| **Classification (SRS Check)** | **Confirmed Normative SRS Violation** (`FR-BOOK-007`, `NFR-SEC-001`) |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/controllers/payment.controller.js:394-405`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `IT-003b` (`backend/tests/integration/it-001-002-003-integration.test.js`) & re-confirmed in `NFT-001` (`backend/tests/nonfunctional/nft-001-002-nonfunctional.test.js`) — SRS `FR-BOOK-007`, `NFR-SEC-001` |
| **Preconditions** | Synthetic CLIENT creates a `PENDING` booking with an approved synthetic ARTISAN |
| **Steps to reproduce** | 1. Run `npm run test:integration` or `npm run test:nonfunctional` in `backend/`.<br>2. As the CLIENT, call `GET /api/bookings/:id/payment` while booking status is `PENDING`. |
| **Expected result** | Counterpart phone (`artisan.phone`) is masked (`null`) until booking status is `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` (`FR-BOOK-007`). |
| **Actual result** | HTTP `200` returned raw unmasked `artisan.phone: "+250790066321"` in `IT-003b` and `"+250790073390"` in `NFT-001` on `PENDING` bookings. |
| **Severity and priority** | Severity: **Major (Privacy / PII Exposure)** / Priority: **High** |
| **Evidence location** | `testing/evidence/EV-INT-01-execution-log.txt` (`EV-INT-01`) & `testing/evidence/EV-NFT-01-execution-log.txt` (`EV-NFT-01`) |
| **Assigned to / status** | GAKURU Libenz / **FIXED IN CODE (Phase 4A — Pending Formal Retest)** |
| **Resolution / Retest / Regression** | Phase 4A updated `payment.controller.js` (`getBookingPayment`) to mask counterpart phones before `ACCEPTED`; `IT-003b` / `NFT-001` retest & `RG-001` pending |

### Confirmed Defect `DEF-003` *(Phase 2B Integration — Promoted from Suspected to Confirmed SRS Defect)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-003` — `GET /api/categories?includeInactive=true` omits deactivated categories for authenticated `ADMIN` users |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/routes/category.routes.js:17`, `category.controller.js:25`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `IT-003c` (`backend/tests/integration/it-001-002-003-integration.test.js`) — SRS `FR-CAT-001` |
| **Preconditions** | Admin creates and deactivates (`isActive: false`) a synthetic category |
| **Steps to reproduce** | 1. Run `npm run test:integration`.<br>2. Send `GET /api/categories?includeInactive=true` with a valid `ADMIN` Bearer JWT. |
| **Expected result** | Response includes both active and deactivated categories (`found === true`). |
| **Actual result** | Deactivated category was omitted (`found === false`) because `GET /api/categories` lacks optional `authenticate` middleware, leaving `req.user` undefined. |
| **Severity and priority** | Severity: **Moderate** / Priority: **Medium** |
| **Evidence location** | `testing/evidence/EV-INT-01-execution-log.txt` (`EV-INT-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-006` *(Phase 2B Integration — Promoted from Suspected to Confirmed SRS Defect)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-006` — Secondary booking route (`GET /api/bookings/:id/payment`) returns HTTP `200` for soft-deleted bookings |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/controllers/payment.controller.js:375`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `IT-003d` (`backend/tests/integration/it-001-002-003-integration.test.js`) — SRS `FR-BOOK-008` |
| **Preconditions** | Client soft-deletes a booking via `DELETE /api/bookings/:id` (`GET /api/bookings/:id` confirms `404`) |
| **Steps to reproduce** | 1. Run `npm run test:integration`.<br>2. Call `GET /api/bookings/:id/payment` on the soft-deleted booking ID. |
| **Expected result** | HTTP `404` (`Booking not found`), consistent with primary booking endpoints (`FR-BOOK-008`). |
| **Actual result** | HTTP `200` returned full payment details because `getBookingPayment` does not check `booking.deletedAt`. |
| **Severity and priority** | Severity: **Minor** / Priority: **Low** |
| **Evidence location** | `testing/evidence/EV-INT-01-execution-log.txt` (`EV-INT-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-010` *(NEW — Discovered & Reproduced in Phase 2A Functional Testing)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-010` — `PUT /api/artisans/me/availability/slots` accepts overlapping same-day weekly slots instead of rejecting them |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/controllers/availability.controller.js:167-205`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `FT-005` (`backend/tests/functional/ft-005-006-availability-bookings.test.js`) — SRS `FR-AVAIL-001` |
| **Preconditions** | Authenticated synthetic `ARTISAN` |
| **Steps to reproduce** | 1. Run `npm run test:functional`.<br>2. Send `PUT /api/artisans/me/availability/slots` with two overlapping Monday (`dayOfWeek: 1`) slots: `08:00–12:00` and `11:00–15:00`. |
| **Expected result** | HTTP `400` rejecting overlapping same-day recurring slots (`FR-AVAIL-001`). |
| **Actual result** | HTTP `200` accepted and persisted both overlapping Monday slots without checking for interval overlap. |
| **Severity and priority** | Severity: **Moderate** / Priority: **Medium** |
| **Evidence location** | `testing/evidence/EV-FUNC-01-execution-log.txt` (`EV-FUNC-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-011` *(NEW — Discovered & Reproduced in Phase 2A Functional Testing)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-011` — `PATCH /api/artisans/me` fails to auto-reset a `REJECTED` artisan profile back to `PENDING` upon profile edit |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/controllers/artisan.controller.js:276-340`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `FT-004` (`backend/tests/functional/ft-003-004-search-artisan-uploads.test.js`) — SRS `FR-ART-002` |
| **Preconditions** | Synthetic `ARTISAN` profile rejected by `ADMIN` (`verificationStatus: "REJECTED"`) |
| **Steps to reproduce** | 1. Run `npm run test:functional`.<br>2. As the rejected artisan, submit `PATCH /api/artisans/me` with updated `bio`. |
| **Expected result** | Profile `verificationStatus` automatically resets from `REJECTED` to `PENDING` for administrator re-review (`FR-ART-002`). |
| **Actual result** | HTTP `200` updated `bio` but left `verificationStatus === "REJECTED"`, preventing automatic re-entry into the verification queue. |
| **Severity and priority** | Severity: **Moderate** / Priority: **Medium** |
| **Evidence location** | `testing/evidence/EV-FUNC-01-execution-log.txt` (`EV-FUNC-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-012` *(NEW — Discovered & Reproduced in Phase 2A Functional Testing)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-012` — `POST /api/artisans/me/availability/exclusions` accepts past dates (`2020-01-15`) instead of rejecting them |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`backend/src/controllers/availability.controller.js:212-253`) |
| **Environment** | Windows OS, Node.js `v22.20.0`, Ephemeral HTTP server `127.0.0.1:0`, `.env.test` (`seng8325_test.db`) |
| **Related test case ID** | `FT-005` (`backend/tests/functional/ft-005-006-availability-bookings.test.js`) — SRS `FR-AVAIL-002` |
| **Preconditions** | Authenticated synthetic `ARTISAN` |
| **Steps to reproduce** | 1. Run `npm run test:functional`.<br>2. Send `POST /api/artisans/me/availability/exclusions` with `{ date: "2020-01-15", reason: "Past date probe" }`. |
| **Expected result** | HTTP `400` rejecting historical/past dates (`FR-AVAIL-002`). |
| **Actual result** | HTTP `201` created and persisted a `DateExclusion` record for `2020-01-15` (no past-date check or active-booking check exists in `createDateExclusion`). |
| **Severity and priority** | Severity: **Minor** / Priority: **Low** |
| **Evidence location** | `testing/evidence/EV-FUNC-01-execution-log.txt` (`EV-FUNC-01`) |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-001` *(Phase 3A Browser E2E — Promoted from Suspected to Confirmed Critical UI Defect)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-001` — Chat, Payment, and Review UI modals fail to render success states or close after HTTP `200`/`201` due to `res.data?.success` Axios interceptor mismatch |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`frontend/src/api/client.js:28` vs `BookingChatModal.jsx:41,94`, `PaymentModal.jsx:38,83`, `ReviewModal.jsx:28`, `ArtisanDashboardPage.jsx:264`) |
| **Environment** | `http://localhost:5174` (Vite `5.4.21`) → `http://localhost:5001` (`seng8325_dev.db`), Chromium WebView `1280×800` |
| **Related test case ID** | `ST-001`, `NFT-002` — SRS `FR-CHAT-001/002`, `FR-PAY-001..004`, `FR-REV-001`, `NFR-USA-001` |
| **Preconditions** | Booking `#UMR-2026-LKM2DOX` in `ACCEPTED` (Chat) and `COMPLETED` (Payment & Review) states |
| **Steps to reproduce** | 1. Open Chat modal on `#UMR-2026-LKM2DOX` as Artisan, type `"Hello from E2E artisan"`, click `Send`.<br>2. Open Payment modal on `COMPLETED` booking as Client, select `MTN MoMo`, enter `0788123456`, click `Pay 30,000 RWF (Simulated)`.<br>3. Open Review modal as Client, select `5` stars, enter comment, click `Submit Verified Review`. |
| **Expected result** | Chat displays the sent message & clears input; Payment modal displays simulated receipt; Review modal displays confirmation and closes. |
| **Actual result** | All 3 backend requests succeeded (`POST /messages` `201`, `POST /payments/initiate` `200 PAID`, `POST /reviews` `201`) and persisted to SQLite, yet all 3 modals stayed frozen on their pre-submit state because `client.js` unwraps `response.data` while the modals check `res.data?.success` (`undefined`). Payment status appeared only after manual page reload. |
| **Severity and priority** | Severity: **Critical (Core Workflow UI Broken)** / Priority: **High** |
| **Evidence location** | `testing/evidence/screenshots/EV-ST001-05-chat-modal-def001.png`, `EV-ST001-07-payment-modal-def001.png`, `EV-ST001-08-review-modal-def001.png` |
| **Assigned to / status** | GAKURU Libenz / **PARTIALLY RETESTED / FIXED IN CODE (Phase 4A — Pending Formal Retest)** |
| **Resolution / Retest / Regression** | Chat (`BookingChatModal.jsx`) retested locally (`EV-UI-10`); Phase 4A fixed `PaymentModal.jsx`, `ReviewModal.jsx`, & `ArtisanDashboardPage.jsx` (`handleConfirmCash`) in code — formal browser retest & `RG-001` pending |

### Confirmed Defect `DEF-004` *(Phase 3A Browser E2E — Promoted from Suspected to Confirmed UI Defect)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-004` — Admin Verification Queue card renders blank `"yrs • RWF /"` for artisan experience, starting price, and pricing type |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`frontend/src/pages/AdminDashboardPage.jsx:836, 873`) |
| **Environment** | `http://localhost:5174/admin` → `http://localhost:5001` (`seng8325_dev.db`), Chromium WebView `1280×800` |
| **Related test case ID** | `ST-002`, `NFT-002` — SRS `FR-ADMIN-001`, `NFR-USA-001` |
| **Preconditions** | Synthetic artisan `Synthetic E2E Welder` (`4` yrs, `18,000` RWF `HOURLY`) registered in `PENDING` state |
| **Steps to reproduce** | 1. Log in as `admin@umurava.rw` at `http://localhost:5174/login`.<br>2. Open `/admin` → `Artisan Verification Queue` and inspect the `Experience & Rate:` section on `Synthetic E2E Welder`. |
| **Expected result** | Card displays `"4 yrs • 18,000 RWF / HOURLY"`. |
| **Actual result** | Card displays blank **`"yrs • RWF /"`** because JSX reads `yearsExperience`, `hourlyRate`, and `pricingType` instead of API fields `yearsOfExperience`, `startingPrice`, and `priceType`. |
| **Severity and priority** | Severity: **Moderate** / Priority: **Medium** |
| **Evidence location** | `testing/evidence/screenshots/EV-ST002-02-admin-queue-blank-rate-def004.png` |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Before-Fix Evidence Captured)** |
| **Resolution / Retest / Regression** | Pending fix authorization |

### Confirmed Defect `DEF-005` *(Phase 3A Browser E2E — Promoted from Suspected to Confirmed Navigation Defect)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-005` — Clicking Artisan payment/review notifications navigates to client-only `/dashboard` route, displaying `"Access Restricted"` |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`payment.controller.js:227`, `review.controller.js:97` vs `frontend/src/App.jsx:45`) |
| **Environment** | `http://localhost:5174/artisan/dashboard` → `http://localhost:5174/dashboard?booking=ce3e3568-...`, Chromium WebView `1280×800` |
| **Related test case ID** | `ST-001`, `NFT-002` — SRS `FR-NOTIF-001`, `NFR-USA-001` |
| **Preconditions** | Client paid and reviewed booking `#UMR-2026-LKM2DOX`, generating Artisan notifications |
| **Steps to reproduce** | 1. Log in as Artisan `jeanluc.habimana@umurava.rw`.<br>2. Open the Notification Bell dropdown in the navbar.<br>3. Click `"New Review Received"`. |
| **Expected result** | Navigates to `/artisan/dashboard` showing the relevant booking/review details. |
| **Actual result** | Navigated to `/dashboard?booking=ce3e3568-9aeb-42d5-bf38-fdae28b90456` (`CLIENT`-only `ProtectedRoute`), rendering **"Access Restricted: Your current account role is ARTISAN. This section is reserved for CLIENT accounts."** Direct read-only audit of `seng8325_dev.db` also confirmed mismatched `linkUrl` paths on persisted `ST-001`/`ST-002` notifications (`"/dashboard?booking=..."` for artisan payment/review alerts, `"/dashboard/artisan"` for artisan booking/verification alerts, and `"/dashboard/client?booking=..."` for client status alerts). |
| **Severity and priority** | Severity: **Moderate** / Priority: **Medium** |
| **Evidence location** | `testing/evidence/screenshots/EV-ST001-09-artisan-notif-def005-access-restricted.png` |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Before-Fix Evidence Captured)** |
| **Resolution / Retest / Regression** | Pending fix authorization |

### Confirmed Defect `DEF-007` *(Phase 3A Browser E2E — Confirmed UI Feature Gap / Partial SRS Implementation)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-007` — Client Dashboard provides no UI form or link to edit profile (`PATCH /api/auth/me`) or change password (`POST /api/auth/change-password`) |
| **Classification (SRS Check)** | **Confirmed UI Completeness Gap / Partial SRS Implementation** (`FR-USER-002`, `FR-USER-003` backend endpoints passed in `IT-001`; frontend Client UI controls unimplemented) |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`frontend/src/pages/ClientDashboardPage.jsx`) |
| **Environment** | `http://localhost:5174/dashboard`, Chromium WebView `1280×800` |
| **Related test case ID** | `ST-001`, `NFT-002` — SRS `FR-USER-002`, `FR-USER-003` |
| **Preconditions** | Authenticated synthetic `CLIENT` logged into `/dashboard` |
| **Steps to reproduce** | 1. Register/login as `CLIENT` and inspect `/dashboard` and navigation links. |
| **Expected result** | UI controls exist to invoke implemented `PATCH /api/auth/me` and `POST /api/auth/change-password` endpoints. |
| **Actual result** | No profile-edit or password-change form, modal, or route link exists on Client Dashboard (though backend endpoints passed in `IT-001`). |
| **Severity and priority** | Severity: **Minor** / Priority: **Low** |
| **Evidence location** | `testing/evidence/screenshots/EV-ST001-02-client-dashboard-def007.png` |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Before-Fix Evidence Captured)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-013` *(NEW — Phase 3B Accessibility Audit — Confirmed Accessibility / Usability Observation)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-013` — Custom modal dialogs (Chat, Payment, Review) omit ARIA dialog semantics (`role="dialog"`, `aria-modal="true"`) |
| **Classification (SRS Check)** | **Confirmed Accessibility / Usability Observation** (`NFR-ACC-001` documented modal accessibility gap; verified at runtime via DOM inspection) |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`BookingChatModal.jsx`, `PaymentModal.jsx`, `ReviewModal.jsx`) |
| **Environment** | `http://localhost:5174`, Chromium WebView `1280×800` |
| **Related test case ID** | `NFT-002` — SRS `NFR-ACC-001` |
| **Preconditions** | Open Chat, Payment, and Review modals during `ST-001` |
| **Steps to reproduce** | 1. Open each modal (`BookingChatModal`, `PaymentModal`, `ReviewModal`).<br>2. Query DOM for `[role="dialog"]` and `[aria-modal="true"]`. |
| **Expected result** | Each active modal exposes `role="dialog"` and `aria-modal="true"` for assistive technologies (`NFR-ACC-001`). |
| **Actual result** | All 3 modals returned `role="dialog"` count = `0` and `aria-modal="true"` count = `0`. |
| **Severity and priority** | Severity: **Minor** / Priority: **Low** |
| **Evidence location** | `testing/evidence/screenshots/EV-ST001-05-chat-modal-def001.png`, `EV-ST001-07-payment-modal-def001.png`, `EV-ST001-08-review-modal-def001.png` |
| **Assigned to / status** | Unassigned / **OPEN (Confirmed — Not Fixed; scope limited to modal `role="dialog"` & `aria-modal="true"` checks, not a complete WCAG accessibility assessment)** |
| **Resolution / Retest / Regression** | Pending |

### Confirmed Defect `DEF-014` *(NEW — Post-Phase 3 Investigation — Runtime Crash in Client Booking Details Modal)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-014` — Clicking `Details` on a Client booking card crashes `<ClientDashboardPage>` with `Uncaught ReferenceError: X is not defined` |
| **Classification (SRS Check)** | **Confirmed Normative Runtime Crash Defect** (`FR-BOOK-007`, `NFR-REL-001`, `NFR-USA-001` — blocks Booking Details view & its `Open Chat` trigger) |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`frontend/src/pages/ClientDashboardPage.jsx:6-22, 466`) |
| **Environment** | `http://localhost:5174/dashboard` (Vite `5.4.21`), Chromium WebView `1280×800` |
| **Related test case ID** | `ST-001` (Manual Chat/Details Follow-up) |
| **Preconditions** | Authenticated `CLIENT` (`aline.mutesi@gmail.com`) viewing booking `#UMR-2026-7H5BNC8` on `/dashboard` |
| **Steps to reproduce** | 1. Log in as `CLIENT` and navigate to `/dashboard`.<br>2. Click the `Details` button on booking card `#UMR-2026-7H5BNC8`. |
| **Expected result** | `Appointment Specs` modal opens cleanly displaying booking details, close icon (`X`), and `Open Chat` button. |
| **Actual result** | Entire page crashed to a blank white screen with console error `Uncaught ReferenceError: X is not defined` because `X` was rendered on line `466` without being imported from `lucide-react`. |
| **Severity and priority** | Severity: **Major (Full Page Crash)** / Priority: **High** |
| **Evidence location** | Browser console trace (post-Phase 3 investigation) & after-fix capture `testing/evidence/screenshots/EV-UI-09-client-details-retest-def014.png` |
| **Assigned to / status** | GAKURU Libenz / **RETESTED LOCALLY (PASS — Pending Formal `RG-001` Regression)** |
| **Resolution / fix reference** | Imported `X` from `lucide-react` in `frontend/src/pages/ClientDashboardPage.jsx:L22` |
| **Retest / Regression result** | Live browser retest confirmed modal opens with `0` console errors (`EV-UI-09`); `RG-001` pending |

### Confirmed Defect `DEF-015` *(NEW — Post-Phase 3 Investigation — `CANCELLED` Booking Chat UI Discrepancy)*

| Field | Details |
| :--- | :--- |
| **Defect ID and title** | `DEF-015` — Client & Artisan dashboards rendered `Chat` / `Open Chat` buttons on `CANCELLED` bookings despite SRS `FR-CHAT-002` & `BR-13` making chat inaccessible on `CANCELLED` bookings |
| **Classification (SRS Check)** | **Confirmed Normative SRS UI Alignment Defect** (`FR-CHAT-001`, `FR-CHAT-002`, `BR-13`) |
| **Date reported / reporter** | 16 December 2026 / GAKURU Libenz (`25947`) |
| **Build / version** | `testing/seng-8325-group-e` @ commit `7e1687c` (`ClientDashboardPage.jsx:367, 523`; `ArtisanDashboardPage.jsx:820`) |
| **Environment** | `http://localhost:5174` + `http://localhost:5001` (`message.controller.js:58-70`) |
| **Related test case ID** | `FT-008`, `ST-001` |
| **Preconditions** | Booking in `CANCELLED` state viewed on Client or Artisan dashboard |
| **Steps to reproduce** | 1. Inspect `Chat` button visibility logic in `ClientDashboardPage.jsx` & `ArtisanDashboardPage.jsx`.<br>2. Request `GET` or `POST /api/bookings/:id/messages` on a `CANCELLED` booking. |
| **Expected result** | Per `FR-CHAT-002` & `BR-13`, chat is accessible only on `ACCEPTED`, `IN_PROGRESS`, or `COMPLETED` bookings and inaccessible on `PENDING`/`DECLINED`/`CANCELLED`; UI should not offer a `Chat` button on `CANCELLED` bookings. |
| **Actual result** | Frontend displayed `Chat` / `Open Chat` buttons for `CANCELLED` bookings while backend `message.controller.js` correctly returned HTTP `400`. |
| **Severity and priority** | Severity: **Minor** / Priority: **Medium** |
| **Evidence location** | Isolated `seng8325_test.db` check (`GET`/`POST` HTTP `400`) & frontend `git diff` |
| **Assigned to / status** | GAKURU Libenz / **RETESTED LOCALLY (PASS — Pending Formal `RG-001` Regression)** |
| **Resolution / fix reference** | Restricted `Chat` / `Open Chat` button visibility strictly to `['ACCEPTED', 'IN_PROGRESS', 'COMPLETED']` in `ClientDashboardPage.jsx` (`L368, L524`) & `ArtisanDashboardPage.jsx` (`L820`); backend kept untouched |
| **Retest / Regression result** | Verified `CANCELLED` `GET`/`POST /messages` return `400` on `seng8325_test.db` and `COMPLETED` read-only chat works (`EV-UI-10`); `RG-001` pending |

---

## 8. Evidence Management Register (Guide Sec. 10.1)

| Evidence ID | Related Test / Defect | Type | Description | File Name / Location | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `EV-UNIT-01` | `UT-ENV-01`, `UT-001`–`UT-012`, `DEF-009` | Automated Test Execution Log (TAP) | Complete `npm run test:unit` output (`73` tests: `72` pass, `1` fail exposing `DEF-009`) | `testing/evidence/EV-UNIT-01-execution-log.txt` | 15 Dec 2026 |
| `EV-COV-UNIT-01` | `UT-001`–`UT-012` | V8 Coverage Table Log | Complete `npm run test:coverage` output (`96.83%` line, `97.14%` branch, `100.00%` function across 20 modules) | `testing/evidence/EV-COV-UNIT-01-coverage-report.txt` | 15 Dec 2026 |
| `EV-COV-LCOV-01` | `UT-001`–`UT-012` | Machine-Readable LCOV Report | Exact per-file line (`977/1009`), branch (`136/140`), and function (`51/51`) hit records | `testing/evidence/EV-COV-UNIT-01.lcov` | 15 Dec 2026 |
| `EV-FUNC-01` | `FT-001`–`FT-010`, `DEF-010`, `DEF-011`, `DEF-012` | Automated Functional Log (TAP) | Complete `npm run test:functional` output (`32` tests: `29` pass, `3` fail) | `testing/evidence/EV-FUNC-01-execution-log.txt` | 16 Dec 2026 |
| `EV-INT-01` | `IT-001`–`IT-003`, `DEF-002`, `DEF-003`, `DEF-006` | Automated Integration Log (TAP) | Complete `npm run test:integration` output (`8` tests: `5` pass incl. Prisma `P2002`/`P2025`/`P2003`, `3` fail) | `testing/evidence/EV-INT-01-execution-log.txt` | 16 Dec 2026 |
| `EV-NFT-01` | `NFT-001`, `NFT-002`, `DEF-002` | Automated Non-Functional Log (TAP) | Complete `npm run test:nonfunctional` output (`5` tests: `4` pass, `1` fail `DEF-002` PII) | `testing/evidence/EV-NFT-01-execution-log.txt` | 16 Dec 2026 |
| `EV-NFT-02` | `NFT-002` | JSON Performance Benchmark | Measured machine specs, `30×` sequential latencies (4 endpoints), & `20×` concurrent burst metrics | `testing/evidence/EV-NFT-02-performance-metrics.json` | 16 Dec 2026 |
| `EV-ST001-01` | `ST-001`, `NFT-002` | Browser Screenshot (PNG) | Landing page (`1280×800`) showing healthy backend banner | `testing/evidence/screenshots/EV-ST001-01-landing-desktop.png` | 16 Dec 2026 |
| `EV-ST001-02` | `ST-001`, `DEF-007` | Browser Screenshot (PNG) | Client Dashboard after synthetic registration (no Edit Profile / Change Password controls) | `testing/evidence/screenshots/EV-ST001-02-client-dashboard-def007.png` | 16 Dec 2026 |
| `EV-ST001-03` | `ST-001` | Browser Screenshot (PNG) | Public artisan detail page (Jean-Luc Habimana) verifying phone & NID withheld | `testing/evidence/screenshots/EV-ST001-03-artisan-detail-privacy.png` | 16 Dec 2026 |
| `EV-ST001-04` | `ST-001` | Browser Screenshot (PNG) | Client Dashboard showing newly created `PENDING` booking `#UMR-2026-LKM2DOX` | `testing/evidence/screenshots/EV-ST001-04-booking-created-pending.png` | 16 Dec 2026 |
| `EV-ST001-05` | `ST-001`, `DEF-001`, `DEF-013` | Browser Screenshot (PNG) | Before-fix evidence: Chat modal blank after HTTP `201` send (`DEF-001`) | `testing/evidence/screenshots/EV-ST001-05-chat-modal-def001.png` | 16 Dec 2026 |
| `EV-ST001-06` | `ST-001` | Browser Screenshot (PNG) | Artisan Dashboard showing `#UMR-2026-LKM2DOX` transitioned to `COMPLETED` | `testing/evidence/screenshots/EV-ST001-06-artisan-booking-completed.png` | 16 Dec 2026 |
| `EV-ST001-07` | `ST-001`, `DEF-001`, `DEF-013` | Browser Screenshot (PNG) | Before-fix evidence: Payment modal frozen on form after HTTP `200 PAID` (`DEF-001`) | `testing/evidence/screenshots/EV-ST001-07-payment-modal-def001.png` | 16 Dec 2026 |
| `EV-ST001-08` | `ST-001`, `DEF-001`, `DEF-013` | Browser Screenshot (PNG) | Before-fix evidence: Review modal frozen on form after HTTP `201` (`DEF-001`) | `testing/evidence/screenshots/EV-ST001-08-review-modal-def001.png` | 16 Dec 2026 |
| `EV-ST001-09` | `ST-001`, `DEF-005` | Browser Screenshot (PNG) | Before-fix evidence: `"Access Restricted"` page after clicking Artisan notification (`DEF-005`) | `testing/evidence/screenshots/EV-ST001-09-artisan-notif-def005-access-restricted.png` | 16 Dec 2026 |
| `EV-ST002-01` | `ST-002` | Browser Screenshot (PNG) | Admin Verification Queue top view for `Synthetic E2E Welder` | `testing/evidence/screenshots/EV-ST002-01-admin-queue-top.png` | 16 Dec 2026 |
| `EV-ST002-02` | `ST-002`, `DEF-004` | Browser Screenshot (PNG) | Before-fix evidence: Admin Queue showing unmasked NID & blank `"Experience & Rate: yrs • RWF /"` (`DEF-004`) | `testing/evidence/screenshots/EV-ST002-02-admin-queue-blank-rate-def004.png` | 16 Dec 2026 |
| `EV-ST002-03` | `ST-002` | Browser Screenshot (PNG) | Admin Dashboard confirming approval of `Synthetic E2E Welder` | `testing/evidence/screenshots/EV-ST002-03-admin-approved-artisan.png` | 16 Dec 2026 |
| `EV-ST002-04` | `ST-002` | Browser Screenshot (PNG) | Public `/search` displaying newly approved `Synthetic E2E Welder` (`4 yrs exp`, `18,000 RWF / hr`) | `testing/evidence/screenshots/EV-ST002-04-public-discovery-approved.png` | 16 Dec 2026 |
| `EV-NFT002-01` | `NFT-002` | Browser Screenshot (PNG, `360×800`) | Mobile `360×800` Landing Page responsive verification (`0` horizontal overflow) | `testing/evidence/screenshots/EV-NFT002-01-mobile-360-landing.png` | 16 Dec 2026 |
| `EV-NFT002-02` | `NFT-002` | Browser Screenshot (PNG, `360×800`) | Mobile `360×800` Search Page responsive verification (`0` horizontal overflow) | `testing/evidence/screenshots/EV-NFT002-02-mobile-360-search.png` | 16 Dec 2026 |
| `EV-UI-01` | Public Homepage Label Fix | Browser Screenshot (PNG, `1024×640`) | Post-correction public landing page displaying `"Software Testing Course Project • Kigali, Rwanda"` banner | `testing/evidence/screenshots/EV-UI-01-landing-testing-banner.png` | 16 Dec 2026 |
| `EV-UI-02` | Anchor Nav Fix (`/#categories`) | Browser Screenshot (PNG, `1024×640`) | Public homepage scrolled cleanly to `"Browse Artisans by Trade"` (`#categories`) below sticky navbar | `testing/evidence/screenshots/EV-UI-02-landing-categories.png` | 16 Dec 2026 |
| `EV-UI-03` | Anchor Nav Fix (`/#how-it-works`) | Browser Screenshot (PNG, `1024×640`) | Public homepage scrolled cleanly to `"How Umurava Connects You"` (`#how-it-works`) 4-step workflow | `testing/evidence/screenshots/EV-UI-03-landing-how-it-works.png` | 16 Dec 2026 |
| `EV-UI-04` | `FT-002` (UI Reference) | Browser Screenshot (PNG, `1024×640`) | Sign-In page (`/login`) with form inputs and local development Quick Demo Login pills | `testing/evidence/screenshots/EV-UI-04-login-page.png` | 16 Dec 2026 |
| `EV-UI-05` | `FT-001` (UI Reference) | Browser Screenshot (PNG, `1024×640`) | Client Registration page (`/register`) showing required client fields & password rules | `testing/evidence/screenshots/EV-UI-05-register-client.png` | 16 Dec 2026 |
| `EV-UI-06` | `FT-001` / `ST-002` (UI Ref) | Browser Screenshot (PNG, `1024×640`) | Artisan Registration page (`/register?role=ARTISAN`) showing trade, district, pricing, & 16-digit NID fields | `testing/evidence/screenshots/EV-UI-06-register-artisan.png` | 16 Dec 2026 |
| `EV-UI-07` | `FT-003` (UI Reference) | Browser Screenshot (PNG, `1024×640`) | Desktop Artisan Search & Discovery (`/search`) showing verified artisans and filter controls | `testing/evidence/screenshots/EV-UI-07-search-artisans-desktop.png` | 16 Dec 2026 |
| `EV-UI-08` | `FT-005` / `FT-006` (UI Ref) | Browser Screenshot (PNG, `1024×640`) | Booking Request page (`/book/:artisanId`) showing live availability date & time-slot selector (read-only) | `testing/evidence/screenshots/EV-UI-08-booking-page-slots.png` | 16 Dec 2026 |
| `EV-UI-09` | `DEF-014` Retest (`RT-002`) | Browser Screenshot (PNG, `1024×640`) | **After-fix evidence:** Client Booking Details modal (`#UMR-2026-7H5BNC8`) opening cleanly with `X` close icon & `Open Chat` button | `testing/evidence/screenshots/EV-UI-09-client-details-retest-def014.png` | 16 Dec 2026 |
| `EV-UI-10` | `DEF-001` (Chat) & `DEF-015` Retest (`RT-001`) | Browser Screenshot (PNG, `1024×640`) | **After-fix evidence:** Client Chat modal (`#UMR-2026-7H5BNC8`) loading chronological history with read receipts & `COMPLETED` read-only banner | `testing/evidence/screenshots/EV-UI-10-client-chat-retest-def001.png` | 16 Dec 2026 |
| `EV-UI-11` | `ST-001` / `FT-006` (UI Ref) | Browser Screenshot (PNG, `1024×640`) | Artisan Dashboard (`/artisan/dashboard`) `Booking Requests` tab for Divine Uwase | `testing/evidence/screenshots/EV-UI-11-artisan-bookings-tab.png` | 16 Dec 2026 |
| `EV-UI-12` | `FT-005` (UI Reference) | Browser Screenshot (PNG, `1024×640`) | Artisan Dashboard `Working Hours & Days Off` weekly schedule & date exclusion interface | `testing/evidence/screenshots/EV-UI-12-artisan-availability-tab.png` | 16 Dec 2026 |
| `EV-UI-13` | `FT-004` / `FR-ART-001` (UI Ref) | Browser Screenshot (PNG, `1024×640`) | Artisan Dashboard `Edit Profile & Pricing` form (category, experience, RWF rate, district, bio) | `testing/evidence/screenshots/EV-UI-13-artisan-edit-profile-tab.png` | 16 Dec 2026 |
| `EV-UI-14` | `FT-004` / `FR-ART-003` (UI Ref) | Browser Screenshot (PNG, `1024×640`) | Artisan Dashboard `Portfolio` gallery & image upload interface (`2/10` images) | `testing/evidence/screenshots/EV-UI-14-artisan-portfolio-certs-tab.png` | 16 Dec 2026 |
| `EV-UI-15` | `FT-010` / `FR-ADMIN-001` | Browser Screenshot (PNG, `1024×640`) | Admin Dashboard (`/admin`) `Overview & Metrics` KPIs, top artisans, & recent bookings | `testing/evidence/screenshots/EV-UI-15-admin-overview-stats.png` | 16 Dec 2026 |
| `EV-UI-16` | `FT-010` / `FR-ADMIN-003` | Browser Screenshot (PNG, `1024×640`) | Admin Dashboard `User Management` directory & account status controls (`12` users) | `testing/evidence/screenshots/EV-UI-16-admin-users-management.png` | 16 Dec 2026 |
| `EV-UI-17` | `FT-010` / `FR-CAT-002..003` | Browser Screenshot (PNG, `1024×640`) | Admin Dashboard `Categories Management` interface (`7` active Rwandan trades) | `testing/evidence/screenshots/EV-UI-17-admin-categories-tab.png` | 16 Dec 2026 |
| `EV-UI-18` | `FT-009` / `FR-REV-003` | Browser Screenshot (PNG, `1024×640`) | Admin Dashboard `Review Moderation` interface showing verified client reviews | `testing/evidence/screenshots/EV-UI-18-admin-reviews-tab.png` | 16 Dec 2026 |

---

## 9. Test Execution Summary (Guide p. 10–11)

Formula: `Pass rate (%) = Passed ÷ (Passed + Failed) × 100` (Blocked and Not Run reported separately).

### A. By Catalogue Test Case ID (Master Catalogue Level)

| Activity | Planned | Passed | Failed | Blocked | Not Run | Pass Rate (`Passed ÷ (Passed + Failed)`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Unit Testing (Phase 1)** | `14` | `13` | `1` | `0` | `0` | **`92.86%`** (`13 ÷ 14`) |
| **Functional Testing (Phase 2A)** | `10` | `8` | `2` | `0` | `0` | **`80.00%`** (`8 ÷ 10`) |
| **Integration Testing (Phase 2B)** | `3` | `2` | `1` | `0` | `0` | **`66.67%`** (`2 ÷ 3`) |
| **Overall System & Non-Functional Testing (Phase 3)** | `4` | `0` | `4` | `0` | `0` | **`0.00%`** (`0 ÷ 4` — all 4 exposed real UI/Security/A11y defects despite backend workflows & performance passing) |
| **Regression Testing (Phase 4)** | `1` | `0` | `0` | `0` | `1` | `N/A` (`0` executed; `1` Not Run) |
| **TOTAL** | **`32`** | **`23`** | **`8`** | **`0`** | **`1`** | **`74.19%`** (`23 ÷ 31` executed; `1` Not Run) |

### B. By Automated `node:test` Case Count (Phases 1, 2 & 3B — Excluding Interactive Browser E2E)

| Suite | Executed | Passed | Failed | Skipped | Pass Rate |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Phase 1 Unit (`tests/unit/*.test.js` — 8 files) | `73` | `72` | `1` (`DEF-009`) | `0` | **`98.63%`** (`72 ÷ 73`) |
| Phase 2A Functional (`tests/functional/*.test.js` — 5 files) | `32` | `29` | `3` (`DEF-010`, `DEF-011`, `DEF-012`) | `0` | **`90.63%`** (`29 ÷ 32`) |
| Phase 2B Integration (`tests/integration/*.test.js` — 1 file) | `8` | `5` | `3` (`DEF-002`, `DEF-003`, `DEF-006`) | `0` | **`62.50%`** (`5 ÷ 8`) |
| Phase 3B Non-Functional (`tests/nonfunctional/*.test.js` — 1 file) | `5` | `4` | `1` (`DEF-002` PII) | `0` | **`80.00%`** (`4 ÷ 5`) |
| **CUMULATIVE AUTOMATED `node:test` TOTAL** | **`118`** | **`110`** | **`8`** | **`0`** | **`93.22%`** (`110 ÷ 118`) |

### C. Separate Interactive Browser E2E System Cases (Phase 3A — Not Included in `node:test` Count Above)

| Test Case ID | Execution Mode | Executed | Passed | Failed | Evidence |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `ST-001` | Live Browser (`http://localhost:5174` → `http://localhost:5001`) | `1` | `0` | `1` (`DEF-001`, `DEF-005`, `DEF-007`) | `EV-ST001-01`..`09` (`9` PNGs) |
| `ST-002` | Live Browser (`http://localhost:5174` → `http://localhost:5001`) | `1` | `0` | `1` (`DEF-004`) | `EV-ST002-01`..`04` (`4` PNGs) |
| **BROWSER E2E SUBTOTAL** | *(Plus `EV-NFT002-01`..`02` mobile/A11y checks)* | **`2`** | **`0`** | **`2`** | **`15` PNG Screenshots Total** |

---

## 10. Appendix B — Test Traceability Matrix (Phase 3 Updated Snapshot)

| Requirement ID | Requirement Summary | Test Case ID(s) | Testing Level | Status | Defect ID(s) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-AUTH-001` | Client registration & `+250` phone normalization | `UT-001`, `UT-008a/b`, `FT-001`, `ST-001` | Unit, Functional, System | **PASS (API/E2E) / `DEF-009` (Unit)** | `DEF-009` |
| `FR-AUTH-002`–`005` | Artisan registration, `ADMIN` block, bcrypt, login JWT | `UT-008a`, `FT-001`, `FT-002`, `ST-002` | Unit, Functional, System | **`PASS`** | — |
| `FR-AUTH-006`, `008` | Deactivated block (mid-session JWT revocation) & RBAC | `UT-012`, `FT-002`, `IT-001`, `NFT-001` | Unit, Functional, Integration, Security | **`PASS`** *(JWT fail-closed hardening added in Phase 4A; pending `RG-001`)* | — |
| `FR-AUTH-007` | IP brute-force rate limit (`50 req / 15 min` on `/register` & `/login` outside `NODE_ENV=test`) | *None (Skipped by config)* | Non-Functional / Security | **`NOT TESTED`** *(Disabled in `NODE_ENV=test` by design in `rateLimit.middleware.js`)* | — |
| `FR-USER-001`–`003` | Profile retrieval, `PATCH /auth/me`, `POST /auth/change-password` | `UT-006`, `UT-008a`, `FT-002`, `IT-001`, `ST-001` | Unit/API (`PASS`), System UI (`FAIL`) | **PARTIAL (Backend `PASS` / UI `FAIL`)** | **`DEF-007`** *(Confirmed)* |
| `FR-CAT-001` | Public active categories & Admin `?includeInactive=true` | `UT-011`, `IT-003` | Unit (`PASS`), Integration (`FAIL`) | **`FAIL`** | **`DEF-003`** *(Confirmed)* |
| `FR-CAT-002`–`003` | Admin category create/update & smart soft/hard delete | `UT-011`, `FT-010` | Unit, Functional | **`PASS`** | — |
| `FR-ART-001`, `003`, `004` | Artisan profile update, portfolio & certificate uploads | `UT-009`, `FT-004` | Unit, Functional | **`PASS`** | — |
| `FR-ART-002` | Auto-reset `REJECTED → PENDING` on artisan profile edit | `FT-004` | Functional (`FAIL`) | **`FAIL`** | **`DEF-011`** *(Confirmed)* |
| `FR-SEARCH-001`–`004` | Public search, filters, PII suppression, 30 districts | `UT-006/007/009`, `FT-003`, `ST-001`, `ST-002`, `NFT-001` | Unit, Functional, System, Security | **`PASS`** | — |
| `FR-AVAIL-001` | Atomic weekly slot replacement with overlap guard | `UT-010`, `FT-005` | Unit (`PASS`), Functional (`FAIL`) | **`FAIL`** | **`DEF-010`** *(Confirmed)* |
| `FR-AVAIL-002` | Date exclusions (future-only & duplicate guard) | `UT-010`, `FT-005` | Unit (`PASS`), Functional (`FAIL`) | **`FAIL`** | **`DEF-012`** *(Confirmed)* |
| `FR-AVAIL-003` | Free-window & bookable slot subtraction engine | `UT-004`, `FT-005` | Unit, Functional | **`PASS`** | — |
| `FR-BOOK-001`–`006` | Booking creation, pricing, concurrent overlap guard, lifecycle, cancellation | `UT-002/005/010`, `FT-005/006`, `IT-002`, `ST-001` | Unit, Functional, Integration, System | **`PASS`** | — |
| `FR-BOOK-007` | Counterpart phone masking until `ACCEPTED` & booking details display | `FT-006`, `IT-003`, `NFT-001`, `ST-001` | Functional (`PASS`), Integration/Security (`FAIL` baseline) | **`FAIL` (Baseline)** *(Phase 4A fixed `DEF-002` in code, pending formal retest; `DEF-014` retested locally `EV-UI-09`)* | **`DEF-002`**, **`DEF-014`** |
| `FR-BOOK-008` | Soft-delete consistency across primary & secondary routes | `FT-006`, `IT-003` | Functional (`PASS`), Integration (`FAIL`) | **`FAIL`** | **`DEF-006`** *(Open)* |
| `FR-PAY-001`–`005` | Simulated MoMo/Airtel/Cash payments, carrier match, ledger FK `Restrict` | `UT-001/003/011`, `FT-007`, `IT-003`, `ST-001`, `NFT-002` | Unit/API/DB (`PASS`), Browser UI (`FAIL` baseline) | **PARTIAL (API `PASS` / UI Phase 4A fixed, pending retest)** | **`DEF-001`** *(Pending formal retest)* |
| `FR-REV-001`–`003` | Verified reviews, artisan reply, admin hide & rating recalc | `UT-011`, `FT-009`, `ST-001` | Unit/API (`PASS`), Browser UI (`FAIL` baseline) | **PARTIAL (API `PASS` / UI Phase 4A fixed, pending retest)** | **`DEF-001`** *(Pending formal retest)* |
| `FR-CHAT-001`–`002` | Booking chat, XSS escaping, read-only rules, `BR-13` status gating | `UT-011`, `FT-008`, `ST-001` | Unit/API (`PASS`), Browser UI (retested locally) | **Retested Locally (`EV-UI-10`) — Pending `RG-001`** | **`DEF-001`** *(Chat retested)*, **`DEF-015`** *(Retested locally)* |
| `FR-NOTIF-001` | Notifications creation, unread count, mark-read, & click navigation | `IT-002`, `ST-001` | Integration API (`PASS`), Browser UI (`FAIL`) | **PARTIAL (API `PASS` / UI `FAIL`)** | **`DEF-005`** *(Open)* |
| `FR-ADMIN-001`–`003` | Admin stats, unmasked NID queue, verification, user suspension | `UT-011`, `FT-010`, `ST-002` | Unit/API (`PASS`), Browser Queue UI (`FAIL`) | **PARTIAL (API `PASS` / UI `FAIL`)** | **`DEF-004`** *(Open)* |
| `NFR-PERF-001`, `NFR-AVAIL-001`, `NFR-REL-001`, `NFR-INT-001`, `NFR-COMP-001` | Performance, availability, reliability, data integrity, recovery, compatibility | `IT-002`, `IT-003`, `NFT-002` | Integration & Non-Functional | **`PASS`** *(Local dev DB workload)* | — |
| `NFR-SEC-001` | Security & PII protection | `UT-006/012`, `IT-003`, `NFT-001` | Unit/API (`PASS` partial), Security (`FAIL` baseline) | **`FAIL` (Baseline)** *(Phase 4A fixed `DEF-002` & `JWT_SECRET`, pending formal retest)* | **`DEF-002`** *(Pending formal retest)* |
| `NFR-USA-001`, `NFR-ACC-001` | Usability & Accessibility | `ST-001`, `ST-002`, `NFT-002` | Browser System & Non-Functional (`FAIL`) | **`FAIL`** | **`DEF-001`**, **`DEF-004`**, **`DEF-005`**, **`DEF-007`**, **`DEF-013`** *(limited modal ARIA check)*, **`DEF-014`** |

*Traceability Footnote:* `UT-ENV-01` traces to Software Test Plan Sections 4 & 11 (database/environment isolation safeguard) rather than an SRS `FR-*` identifier. Overall SRS Functional Coverage = `46 / 47` FRs exercised (`97.87%`), with `FR-AUTH-007` explicitly documented as `NOT TESTED` under `NODE_ENV=test`.

---

## 11. Appendix C — Test Environment & Database Integrity Record (Guide p. 11 — Reconciled Post-Phase 4A)

| Item | Details |
| :--- | :--- |
| **Environment / purpose** | Isolated SENG 8325 Group E Software Testing Workspace (`C:\Users\user\Desktop\UMURAVA-SENG8325-GroupE`), completely separated from Software Modeling (`UMURAVA`) |
| **Hardware / device** | Local Windows workstation: `Intel(R) Core(TM) i5-6200U CPU @ 2.30GHz` (`4` logical cores), `23.88 GB` RAM |
| **Operating system / version** | `Windows_NT 10.0.19045` (`x64`, PowerShell shell) |
| **Browser / runtime / platform** | Node.js `v22.20.0` (built-in `node:test`, V8 `--experimental-test-coverage`, `--env-file=.env.test`), npm `10.9.3`, Express `4.21.1`, Prisma `5.22.0`, React `18.3.1`, Vite `5.4.21`; Built-in Chromium WebView (`1280×800` / `1024×640` desktop & `360×800` mobile) |
| **Application build / version** | Umurava v1.0, branch `testing/seng-8325-group-e`, baseline commit `7e1687c` (12 Prisma models) + local uncommitted Post-Phase 3 & Phase 4A targeted fixes |
| **Development DB (`seng8325_dev.db`)** | **Verified Hash Audit Trail (Never Reset):**<br>1. *Pre-Phase-3 Seeded Baseline (4 Nov – 16 Dec, preserved through Phases 1 & 2):* `253,952 B`, SHA-256 `05355C673A2D37020A70B66DC91B9ECB773D560DECCD45ACD152C4E0A3246F88` (`9` users, `5` artisans, `0` bookings).<br>2. *Post-Phase-3A Browser E2E:* `253,952 B`, SHA-256 `AA396B38BDCC9A8BEEDB999977B9A0BC1E579BEFDC02508716B74A37679339C7` (added `UMR-2026-LKM2DOX` & `Synthetic E2E Welder`).<br>3. *Pre-Chat-Fix Manual Testing:* `253,952 B`, SHA-256 `CE8D018B874CF6C4C165171E2B3389FE8800A0806BBF96E085CB964694838BF3`.<br>4. *Post-Chat-Retest:* `253,952 B`, SHA-256 `8111F240A8E563DADE623A5BAA270C641C391821A9C6153ED337AE6CD2F42DA4`.<br>5. *Current Verified State (Unchanged through Phase 4A & Read-Only Screenshot Capture):* `262,144 B`, MTime `2026-12-16T16:14:53.496Z`, SHA-256 **`4998FB592E6448E7F697F4E931B28A49499B23CCF6350A34D3551E3FAD8A183B`** (`12` users, `7` artisan profiles, `7` categories, `2` bookings, `2` payments, `2` reviews, `14` messages [`14/14` read], `20` notifications). Automated `node:test` suites never wrote to `seng8325_dev.db`. |
| **Disposable Test DB (`seng8325_test.db`)** | **Verified Hash Audit Trail (Never Reset):**<br>1. *Pre-Phase-2 Seeded Baseline:* `253,952 B`, SHA-256 `6A6B6A79DF5B253BA90DACC0AB0DBA34B1DEA402279B631AD38F748086F357A`.<br>2. *Post-Phase-3B:* `262,144 B`, SHA-256 `1D60EAD0A48D7B579D5D4BA5553FEA43616037EF915466566252A756855F3703`.<br>3. *Current Verified State (Unchanged through Phase 4A & Report Prep):* `262,144 B`, MTime `2026-12-16T13:13:33.665Z`, SHA-256 **`ABAB07E4D1DC578A0664ACEBC7F43018D24B5BD366FA4B0979946AB6D5F6278A`** (`9` seeded users, `5` artisans, `7` categories, `0` bookings/payments/reviews/messages/notifications — **`0` leftover synthetic rows**). Original `dev.db` absent. |
| **Network conditions** | Localhost loopback (`http://localhost:5001` backend dev, `http://localhost:5174` frontend dev, ephemeral `127.0.0.1:0` / `PORT=5002` for automated tests; no external payment/SMS network dependencies) |
| **Accounts / roles (no passwords recorded)** | Seeded roles (`2026-11-04`): `ADMIN` (`admin@umurava.rw`), `ARTISAN` (`4` approved + `1` pending), `CLIENT` (`3` clients) + synthetic E2E/manual test accounts in `seng8325_dev.db`; real credentials never stored in evidence logs |
| **Configuration notes** | `.env` and `.env.test` are strictly gitignored; `tests/helpers/testDbGuard.js` enforces fail-closed environment checks; `backend/src/config/jwt.js` enforces fail-closed `JWT_SECRET` validation |
| **Known limitations** | Payments are simulated locally (no live MTN MoMo/Airtel settlement); performance metrics reflect a small local dev SQLite workload; `DEF-013` checked modal ARIA dialog attributes only (not full WCAG/screen-reader accessibility); `FR-AUTH-007` rate limiter is disabled in `NODE_ENV=test`; legacy scripts `test_phase1..6.js` remain unexecuted |
