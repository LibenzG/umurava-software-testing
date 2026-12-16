# UMURAVA — MASTER TEST CASE CATALOGUE (APPENDIX A)

- **Project:** Umurava — Community Skilled Labor & Artisan Booking System
- **Institution:** Adventist University of Central Africa (AUCA), Kigali, Rwanda — Faculty of Information Technology
- **Course:** Software Testing Techniques (`SENG 8325` — Group E)
- **Student / Tester:** GAKURU Libenz (`25947`)
- **Workspace & Branch:** `C:\Users\user\Desktop\UMURAVA-SENG8325-GroupE` (`testing/seng-8325-group-e`, baseline commit `7e1687c`)
- **Reference Baselines:**
  - Lecturer's Guide: `Testing Procedures and_Execution.pdf` (Appendix A: Master Test Case Template, p. 11)
  - Submitted Software Test Plan: `docs/Umurava_Software_Test_Plan_GAKURU_Libenz_25947.pdf` (v1.0, 23 Nov 2026)
  - IEEE SRS v1.0: `docs/Umurava_Software_Requirements_Specification_v1.0.docx` (`47` FRs, `10` NFRs, `12` Prisma models)
- **Last Updated:** 16 December 2026 (Phase 1 Unit, Phase 2 Functional/Integration, Phase 3 System/Non-Functional, Post-Phase 3 Chat/Details Remediation, & Phase 4A Targeted Fixes Recorded; Formal Phase 4A Retesting & Regression `RG-001` Remain `NOT RUN`)

> **Integrity Rule:** Every test case marked `PASS` or `FAIL` below was genuinely executed against isolated `seng8325_test.db`, pure unit imports, or the live Testing browser/server (`http://localhost:5174` + `http://localhost:5001`) and is backed by saved evidence in `testing/evidence/`. Phase 4A code corrections (`DEF-001` remaining modals/cash confirmation, `DEF-002`, and `JWT_SECRET` hardening) have **not yet undergone formal live/database retesting** and are explicitly recorded as pending formal retest. Regression test `RG-001` remains explicitly marked **`NOT RUN`**.

---

## 1. Unit / White-Box Test Cases (Phase 1 — Executed 15 December 2026)

### `UT-ENV-01` — Fail-Closed Test Environment Safety Guard
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-ENV-01` |
| **Title / objective** | Verify fail-closed environment guard rejects development DBs (`seng8325_dev.db`, `dev.db`), non-test `NODE_ENV`, and dev ports (`5000`, `5001`) while accepting `.env.test` |
| **Requirement reference** | Test Plan Sec. 4 & Sec. 11 (Cross-Workspace & DB Isolation Safeguard) |
| **Testing level / technique** | Unit / White-Box (Branch & Exception-Path Testing) |
| **Preconditions** | Node.js `v22.20.0` invoked with `--env-file=.env.test`; zero Prisma/DB connections initialized |
| **Test data** | Active `.env.test` (`NODE_ENV=test`, `DATABASE_URL=file:./seng8325_test.db`, `PORT=5002`); synthetic invalid env objects (`NODE_ENV=development`, `file:./seng8325_dev.db`, `file:./dev.db`, `PORT=5000`, `PORT=5001`, missing `DATABASE_URL`) |
| **Steps (1, 2, 3...)** | 1. Invoke `assertSafeTestEnvironment()` with active process env.<br>2. Invoke `assertSafeTestEnvironment(mockEnv)` for each unsafe env permutation.<br>3. Assert valid env returns `{ safe: true }` and each unsafe env throws a descriptive `SAFETY ABORT` error. |
| **Expected result** | Active `.env.test` passes (`safe: true`); all 6 unsafe env permutations throw fail-closed errors |
| **Actual result** | All 6 `node:test` cases in `tests/unit/testDbGuard.test.js` passed (6/6) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01` (`testing/evidence/EV-UNIT-01-execution-log.txt`) |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-001` — Rwandan Phone Number Normalization (EP & BVA)
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-001` |
| **Title / objective** | Verify `normalizeRwandaPhone()` and `isValidRwandaPhone()` normalize valid MTN/Airtel numbers to E.164 `+2507XXXXXXXX` and reject invalid prefixes, lengths, and non-string inputs |
| **Requirement reference** | `FR-AUTH-001`, `FR-PAY-002` |
| **Testing level / technique** | Unit / Black-Box (EP & BVA) + White-Box (Statement/Branch) |
| **Preconditions** | Pure unit import of `backend/src/utils/phone.js`; no DB or HTTP server |
| **Test data** | Valid: `0788123456`, `0791234567`, `0722345678`, `0733456789`, `+250788123456`, `250791234567`, `788123456`, `+250 (788) 123-456`. Invalid: `0708123456`, `0758123456`, `0888123456`, `+254788123456`, 8-digit `078812345`, 10-digit `07881234567`, `078812345A`, `null`, `undefined`, `""`, `788123456` |
| **Steps (1, 2, 3...)** | 1. Call `normalizeRwandaPhone()` on each valid local, international, bare, and punctuated phone.<br>2. Call `normalizeRwandaPhone()` on invalid prefixes, length boundaries (8/10 subscriber digits), and non-strings.<br>3. Call `isValidRwandaPhone()` and test `RW_PHONE_REGEX`. |
| **Expected result** | Valid numbers normalize to 13-char `+2507XXXXXXXX`; all invalid inputs return `null` / `false` |
| **Actual result** | All 5 normalization/validation subtests in `tests/unit/phone.util.test.js` passed (`98.18%` line, `94.44%` branch; line 46 unreachable defensive code) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-002` — Time Interval Overlap Detection & Comparison
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-002` |
| **Title / objective** | Verify `timesOverlap()` and `compareTimeStrings()` detect overlapping time windows while allowing adjacent touching and disjoint intervals |
| **Requirement reference** | `FR-BOOK-004`, `FR-AVAIL-001` |
| **Testing level / technique** | Unit / White-Box (Decision/Condition Coverage) + Black-Box (BVA) |
| **Preconditions** | Pure unit import of `backend/src/utils/date.js` |
| **Test data** | Overlapping: `[08:00,11:00]` vs `[10:00,12:00]`, `[09:00,11:00]` inside `[08:00,12:00]`, exact `[09:00,10:00]`, 1-min overlap `[09:00,10:01]` vs `[10:00,11:00]`. Non-overlapping: adjacent `[08:00,10:00]` vs `[10:00,12:00]`, disjoint `[08:00,09:00]` vs `[11:00,12:00]` |
| **Steps (1, 2, 3...)** | 1. Execute `compareTimeStrings()` for `<`, `=`, `>` pairs.<br>2. Execute `timesOverlap()` across all 6 overlap topologies.<br>3. Execute `timesOverlap()` across both adjacent and disjoint pairs. |
| **Expected result** | All overlapping pairs return `true`; all adjacent and disjoint pairs return `false` |
| **Actual result** | All overlap and comparison tests in `tests/unit/date-and-booking-number.util.test.js` passed (`100.00%` line/branch/function coverage on `date.js`) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-003` — Telecom Carrier Classification (MTN vs. Airtel)
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-003` |
| **Title / objective** | Verify `getRwandaPhoneCarrier()`, `isValidMtnPhone()`, and `isValidAirtelPhone()` classify `078/079` as `MTN`, `072/073` as `AIRTEL`, and invalid numbers as `null` |
| **Requirement reference** | `FR-PAY-002` |
| **Testing level / technique** | Unit / Black-Box (Decision Table) + White-Box (Branch) |
| **Preconditions** | Pure unit import of `backend/src/utils/phone.js` |
| **Test data** | `0788123456`, `+250799123456` (MTN); `0722123456`, `+250733123456` (AIRTEL); `0700123456`, `null`, `"invalid"` |
| **Steps (1, 2, 3...)** | 1. Assert `078`/`079` return `'MTN'`, `isValidMtnPhone === true`, `isValidAirtelPhone === false`.<br>2. Assert `072`/`073` return `'AIRTEL'`, `isValidAirtelPhone === true`, `isValidMtnPhone === false`.<br>3. Assert invalid inputs return `null`/`false`. |
| **Expected result** | Exact carrier routing across all 4 prefixes and safe `null`/`false` fallback for invalid inputs |
| **Actual result** | All 3 carrier classification subtests in `tests/unit/phone.util.test.js` passed |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-004` — Free-Window Interval Subtraction & Bookable Slot Generation
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-004` |
| **Title / objective** | Verify `timeToMinutes()`, `minutesToTime()`, `computeFreeWindows()` (all 5 overlap/trim/split branches), and `generateBookableSlots()` |
| **Requirement reference** | `FR-AVAIL-003` |
| **Testing level / technique** | Unit / White-Box (Full Statement, Branch, & Path Coverage) |
| **Preconditions** | Pure unit import of `backend/src/utils/availability.js` |
| **Test data** | Working `[08:00,17:00]` with empty, adjacent, engulfing, left-overlap `[07:00,10:30]`, right-overlap `[15:00,18:00]`, unsorted dual interior bookings `[14:00,15:30]` + `[10:00,12:00]`; slot durations `60`m and `30`m; undersized `45`m window |
| **Steps (1, 2, 3...)** | 1. Convert `00:00`, `08:30`, `23:59` to/from minutes.<br>2. Run `computeFreeWindows()` across all 5 interval topologies and multiple unsorted windows.<br>3. Run `generateBookableSlots()` for `60`m, `30`m, and undersized windows. |
| **Expected result** | Exact remaining free windows sorted chronologically; exact start-time slot arrays |
| **Actual result** | All 10 tests in `tests/unit/availability.util.test.js` passed (`100.00%` line, `100.00%` branch, `100.00%` function coverage) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-005` — Africa/Kigali Time Formatting, `HH:mm` Validation, & Booking Number Generation
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-005` |
| **Title / objective** | Verify `formatToKigaliTime()` (UTC+2 CAT), `isValidTimeFormat()` boundaries, and `generateBookingNumber()` format |
| **Requirement reference** | `FR-BOOK-001`, `NFR-PORT-001` (Rwanda `Africa/Kigali` localization) |
| **Testing level / technique** | Unit / Black-Box (BVA) + White-Box (Branch) |
| **Preconditions** | Pure unit imports of `backend/src/utils/date.js` and `backend/src/utils/bookingNumber.js` |
| **Test data** | `2026-12-16T10:00:00.000Z` (expects `12:00` CAT), `null`, `""`, times `00:00`, `23:59`, `24:00`, `12:60`, `8:00` |
| **Steps (1, 2, 3...)** | 1. Format null/empty, ISO string, `Date`, and custom `Intl` options in Kigali timezone.<br>2. Test `isValidTimeFormat()` at valid and out-of-range boundaries.<br>3. Generate two booking numbers and verify `^UMR-YYYY-[A-Z0-9]{4,8}$` uniqueness. |
| **Expected result** | UTC+2 offset applied; exact boundary validation; valid unique `UMR-` numbers generated |
| **Actual result** | All 5 tests passed (`100.00%` line/branch/function on both `date.js` and `bookingNumber.js`) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-006` — National ID Masking & Public Artisan PII Sanitization
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-006` |
| **Title / objective** | Verify `maskNationalId()` and `sanitizePublicArtisan()` redact 16-digit NIDs and strip private fields (`nationalIdNumber`, `verificationNotes`, `passwordHash`, `phone`, `deletedAt`) |
| **Requirement reference** | `FR-USER-001`, `FR-SEARCH-003`, `NFR-SEC-001` |
| **Testing level / technique** | Unit / White-Box (Branch) + Security Privacy Check |
| **Preconditions** | Pure unit import of `backend/src/utils/masking.js` |
| **Test data** | `1199880012345678`, whitespace-padded 16-digit, 15-digit, 17-digit, `null`, number; artisan object with full user & missing user |
| **Steps (1, 2, 3...)** | 1. Assert 16-digit NID masks to `1199*********678`, non-16-digit returns `****************`, null/non-string returns `null`.<br>2. Assert `sanitizePublicArtisan()` removes all PII fields while preserving public fields and handles `null`/missing `user`. |
| **Expected result** | Zero PII fields leaked in returned public object; exact masking across all branches |
| **Actual result** | All 6 masking/sanitization tests in `tests/unit/masking-and-constants.util.test.js` passed (`100.00%` line/branch/function on `masking.js`) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-007` — Rwanda Districts, Domain Enums, `AppError`, & Response Envelopes
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-007` |
| **Title / objective** | Verify 30 official Rwandan districts across 5 provinces, canonical domain enums, `AppError` constructor, and `successResponse`/`errorResponse` formatters |
| **Requirement reference** | `FR-SEARCH-004`, `NFR-MAINT-001` |
| **Testing level / technique** | Unit / Black-Box (EP) + White-Box (Branch) |
| **Preconditions** | Pure imports of `districts.js`, `enums.js`, `appError.js`, `response.js` |
| **Test data** | `'Gasabo'`, `'  huye  '`, `'NYAGATARE'`, `'Nairobi'`, `null`, `123`; `AppError(409, 'Booking conflict')`; mock Express `res` |
| **Steps (1, 2, 3...)** | 1. Assert 5 provinces and 30 unique districts.<br>2. Test `isValidRwandaDistrict()` with valid, mixed-case, invalid, and non-string inputs.<br>3. Verify all 7 enum maps, `AppError`, `successResponse`, and `errorResponse` (defaults and explicit args). |
| **Expected result** | 30 unique districts, exact enum constants, standardized `{ success, message, data/error }` JSON responses |
| **Actual result** | All 5 tests passed (`100.00%` line/branch/function on all 4 modules) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-008a` — Auth Zod Validators (`registerSchema`, `loginSchema`, `updateProfileSchema`, `changePasswordSchema`)
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-008a` |
| **Title / objective** | Verify authentication Zod validation rules for CLIENT/ARTISAN registration, `ADMIN` blocking, password boundaries, artisan conditional `superRefine` fields, profile updates, and password rotation |
| **Requirement reference** | `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-003`, `FR-USER-002`, `FR-USER-003` |
| **Testing level / technique** | Unit / Black-Box (EP & BVA) + White-Box (`superRefine` branch coverage) |
| **Preconditions** | Pure import of `backend/src/validators/auth.validator.js` |
| **Test data** | Valid CLIENT/ARTISAN payloads, `role: 'ADMIN'`, passwords `Pass12!` (7 chars), `Pass123!` (8 chars), `Password!` (no digit), `12345678` (no letter), NID 15/16/17 digits, invalid district/URL |
| **Steps (1, 2, 3...)** | 1. Parse valid CLIENT & ARTISAN payloads.<br>2. Submit `ADMIN` role, weak passwords, missing artisan `categoryId`/`district`/`sector`, invalid phones/NIDs.<br>3. Validate `loginSchema`, `updateProfileSchema`, and `changePasswordSchema`. |
| **Expected result** | Valid payloads pass and transform phone/email; all invalid inputs fail with expected Zod issues |
| **Actual result** | All 9 tests in `UT-008a` passed (`96.41%` line, `94.74%` branch on `auth.validator.js`; lines 99–104 unreachable defensive check) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-008b` — Registration Email Whitespace Trimming Order (Confirmed Defect `DEF-009`)
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-008b` |
| **Title / objective** | Verify `registerSchema` trims leading/trailing whitespace on `email` before validating email format (since `.trim()` is declared on the schema) |
| **Requirement reference** | `FR-AUTH-001` *(SRS Verification Note: `FR-AUTH-001` requires a unique valid email and does not explicitly mandate whitespace trimming; `DEF-009` is therefore classified as a **Confirmed Implementation / Validation-Usability Defect** caused by dead `.trim()` chaining after `.email()` in `auth.validator.js:15-16`.)* |
| **Testing level / technique** | Unit / Black-Box (Boundary / Input Normalization) + White-Box (Schema Chain Inspection) |
| **Preconditions** | Pure import of `backend/src/validators/auth.validator.js` |
| **Test data** | Valid CLIENT payload with `email: "  Aline.Test@Example.RW  "` |
| **Steps (1, 2, 3...)** | 1. Call `registerSchema.safeParse({ ...validClient, email: '  Aline.Test@Example.RW  ' })`.<br>2. Assert `res.success === true` and `res.data.email === 'aline.test@example.rw'`. |
| **Expected result** | Whitespace is trimmed and email passes validation as `'aline.test@example.rw'` |
| **Actual result** | **FAILED:** `res.success === false` (`ZodError: Invalid email address format` on `path: ["email"]`) because `auth.validator.js:15-16` chains `.email(...)` *before* `.trim()` |
| **Status** | **`FAIL`** |
| **Evidence reference** | `EV-UNIT-01` (`testing/evidence/EV-UNIT-01-execution-log.txt`) |
| **Defect reference** | **`DEF-009`** *(Confirmed — Phase 1 Unit Testing)* |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-009` — Artisan Search, Profile Update, & Certificate Upload Validators
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-009` |
| **Title / objective** | Verify `artisanFilterSchema`, `updateArtisanProfileSchema`, and `certificateUploadSchema` enforce pagination, rating, experience, district, NID, and certificate year boundaries |
| **Requirement reference** | `FR-SEARCH-002`, `FR-ART-001`, `FR-ART-004` |
| **Testing level / technique** | Unit / Black-Box (BVA & EP) |
| **Preconditions** | Pure import of `backend/src/validators/artisan.validator.js` |
| **Test data** | `minRating` `-0.1/0/5/5.1`, `limit` `0/1/50/51`, `yearsOfExperience` `-1/0/50/51`, `issueYear` `1969/1970/2026/2027` |
| **Steps (1, 2, 3...)** | 1. Parse empty filter query for defaults (`rating`, `page=1`, `limit=10`).<br>2. Test all numeric and enum boundaries across the 3 schemas. |
| **Expected result** | In-bound values succeed; out-of-bound values fail validation |
| **Actual result** | All 3 test groups passed (`100.00%` line/branch/function on `artisan.validator.js`) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-010` — Booking & Availability Zod Validators
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-010` |
| **Title / objective** | Verify `createBookingSchema`, `updateBookingStatusSchema`, `bookingFilterSchema`, `availabilityQuerySchema`, `updateWeeklySlotsSchema`, and `createDateExclusionSchema` |
| **Requirement reference** | `FR-BOOK-001`, `FR-BOOK-005`, `FR-BOOK-006`, `FR-AVAIL-001`, `FR-AVAIL-002` |
| **Testing level / technique** | Unit / Black-Box (EP & BVA) + White-Box (`.refine()` branches) |
| **Preconditions** | Pure import of `backend/src/validators/booking.validator.js` |
| **Test data** | Aliased fields (`jobDescription`/`serviceDescription`, `address`/`jobAddress`), `startTime >= endTime`, `status: 'PENDING'`, `reason` 501 chars, `dayOfWeek` `7`, empty `slots: []` |
| **Steps (1, 2, 3...)** | 1. Parse valid bookings using both field-alias conventions.<br>2. Test missing description/address, reversed/equal times, invalid district/date/time.<br>3. Test status enum, pagination cap `100/101`, weekly slot array bounds, and date exclusions. |
| **Expected result** | Valid payloads pass; all invalid payloads fail cleanly |
| **Actual result** | All 3 test groups passed (`100.00%` line/branch/function on `booking.validator.js`) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-011` — Payment, Review, Message, Category, & Admin Zod Validators
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-011` |
| **Title / objective** | Verify schemas in `payment.validator.js`, `review.validator.js`, `message.validator.js`, `category.validator.js`, and `admin.validator.js` |
| **Requirement reference** | `FR-PAY-001`, `FR-REV-001`, `FR-REV-002`, `FR-CHAT-001`, `FR-CAT-002`, `FR-ADMIN-002`, `FR-ADMIN-003` |
| **Testing level / technique** | Unit / Black-Box (BVA & Decision Table) + White-Box (`superRefine`) |
| **Preconditions** | Pure imports of all 5 validator modules |
| **Test data** | Payment methods (`MTN_MOMO`/`AIRTEL_MONEY`/`CASH`/`BITCOIN`), rating `0/1/5/6/4.5`, review comment `4/5/500/501` chars, message `""`/`1001`, invalid slug, admin `REJECTED` reason `4` vs `5` chars, `PENDING` status |
| **Steps (1, 2, 3...)** | 1. Validate payment initiation & cash notes.<br>2. Test review/reply/hide bounds.<br>3. Test message trimming/max length and category slug regex.<br>4. Test admin verification `superRefine` (`REJECTED` requires `>= 5` chars; `PENDING` rejected) and query schemas. |
| **Expected result** | Exact enforcement of every schema boundary and conditional rule |
| **Actual result** | All 5 test groups passed (`100.00%` line/branch/function across all 5 modules) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

### `UT-012` — Pure Middleware Units (`authorize`, `validateRequest`, `notFoundHandler`, `errorHandler`)
| Field | Record |
| :--- | :--- |
| **Test case ID** | `UT-012` |
| **Title / objective** | Verify RBAC guard (`401`/`403`/`next`), Zod request validation middleware, `404` handler, and global error handler (`ZodError`, `AppError`, `500`) without initializing Prisma/DB |
| **Requirement reference** | `FR-AUTH-008`, `NFR-REL-001`, `NFR-SEC-001` |
| **Testing level / technique** | Unit / White-Box (Branch & Exception-Path Testing) |
| **Preconditions** | Pure imports with mock Express `req`/`res`/`next`; zero `@prisma/client` import in test file |
| **Test data** | Missing `req.user`, `CLIENT` accessing `['ADMIN','ARTISAN']`, valid `CLIENT`; valid/invalid Zod body & query; `ZodError`, `AppError(409)`, generic `Error` |
| **Steps (1, 2, 3...)** | 1. Test `authorize()` across unauthenticated, forbidden, and allowed callers.<br>2. Test `validateRequest()` success transformation and `ZodError` forwarding.<br>3. Test `notFoundHandler()` and `errorHandler()` for `ZodError`, `AppError`, `res.statusCode >= 400`, and `500` (with stack hidden in `NODE_ENV=test`). |
| **Expected result** | Exact status codes (`401`, `403`, `404`, `400`, `409`, `422`, `500`) and uniform JSON error envelope |
| **Actual result** | All 9 tests in `tests/unit/middleware-unit.test.js` passed (`100.00%` on `role.middleware.js` & `validate.middleware.js`; `65.75%` line / `85.71%` branch on `error.middleware.js` with Prisma error branches lines 35–59 intentionally deferred to Phase 2 Integration Testing) |
| **Status** | **`PASS`** |
| **Evidence reference** | `EV-UNIT-01`, `EV-COV-UNIT-01` |
| **Defect reference** | None |
| **Tester / date** | GAKURU Libenz (`25947`) / 15 Dec 2026 |

---

## 2. Functional & Integration Test Cases (Phase 2 — Executed 16 December 2026 Against `seng8325_test.db`)

All 13 cases below (`FT-001`–`FT-010`, `IT-001`–`IT-003`) were executed on 16 December 2026 via an isolated ephemeral HTTP server (`127.0.0.1:0`) using `backend/.env.test` (`seng8325_test.db`) with scoped synthetic record cleanup (zero DB resets, zero contact with `seng8325_dev.db`).

| Test case ID | Title / objective | Requirement reference | Testing level / technique | Preconditions | Test data | Steps (summary) | Expected result | Actual result | Status | Evidence ref | Defect ref | Tester / date |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FT-001` | Register valid CLIENT & ARTISAN, duplicate email/phone, weak password, invalid phone, and blocked ADMIN role via API | `FR-AUTH-001`, `FR-AUTH-002`, `FR-AUTH-003`, `FR-AUTH-004` | Functional / Black-Box (EP & BVA) | Ephemeral test API bound to `seng8325_test.db` | Valid synthetic client/artisan; duplicate email & cross-format `+250` phone; `Pass12!`; `070...`; `role: ADMIN` | 1. `POST /api/auth/register` valid CLIENT & ARTISAN. 2. Repeat email & cross-format phone. 3. Submit weak password, invalid phone, `ADMIN` role. | Valid → `201` (bcrypt `$2a$10$` in SQLite, `passwordHash` omitted); duplicate → `409`; weak/`ADMIN`/bad phone → `400` | 4/4 automated tests passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-002` | Login success/failure, deactivated account block, missing/invalid JWT, and CLIENT/ARTISAN/ADMIN RBAC | `FR-AUTH-005`, `FR-AUTH-006`, `FR-AUTH-008`, `FR-USER-001` | Functional / Black-Box (Decision Table) | Synthetic active & admin-deactivated users on `seng8325_test.db` | Valid creds, wrong password, unknown email, deactivated user, missing/bad JWT, role test endpoints | 1. Login active, wrong password, unknown, deactivated user. 2. Call `/api/auth/me` with missing/bad JWT & valid artisan JWT. 3. Exercise `/api/auth/test/{client,artisan,admin}`. | Active → `200`; wrong/unknown → `401`; deactivated → `403`; missing/bad JWT → `401`; cross-role → `403`, matching role → `200` | 3/3 automated tests passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-003` | Public artisan search by district/price, pending artisan exclusion, PII suppression, & 30 districts metadata | `FR-SEARCH-001`, `FR-SEARCH-002`, `FR-SEARCH-003`, `FR-SEARCH-004` | Functional / Black-Box (EP & Security) | Seeded approved artisans + synthetic `PENDING` artisan on `seng8325_test.db` | `district=Gasabo`, `minPrice=5000`, `maxPrice=50000`, invalid `district=Nairobi`, pending artisan ID | 1. `GET /api/artisans?limit=50` & check pending exclusion + PII absence. 2. Filter by district/price & test invalid district. 3. `GET /api/artisans/:id` on pending/approved & `GET /api/districts`. | Only `APPROVED` matches returned; `phone`/`nationalIdNumber`/`passwordHash` absent; invalid district `400`; pending ID `404`; 30 districts / 5 provinces | 3/3 automated tests passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-004` | Artisan profile edit (`REJECTED → PENDING` auto-reset), portfolio & certificate uploads, MIME/size/RBAC guards | `FR-ART-001`, `FR-ART-002`, `FR-ART-003`, `FR-ART-004` | Functional / Black-Box (BVA, State, & Negative) | Synthetic artisans + client on `seng8325_test.db` | Admin-rejected artisan bio update; valid PNG & PDF (`< 5 MB`); `.txt` invalid MIME; `> 5 MB` buffer; cross-artisan delete | 1. Reject artisan then `PATCH /api/artisans/me` bio. 2. Upload PNG portfolio, test client `403`, outsider delete `403`, owner delete `200`. 3. Upload valid PDF cert (`201`) & reject `.txt` / `>5 MB` (`400`). | Profile auto-resets `REJECTED → PENDING`; valid uploads `201`; invalid MIME/size `400`; unauthorized `403` | 2/3 passed; **1 FAILED:** `PATCH /api/artisans/me` left rejected artisan in `"REJECTED"` instead of auto-resetting to `"PENDING"` | **`FAIL`** | `EV-FUNC-01` | **`DEF-011`** *(Confirmed)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-005` | Weekly recurring slot overlap guard, future/past/duplicate date exclusions, & booking overlap/adjacent rules | `FR-AVAIL-001`, `FR-AVAIL-002`, `FR-AVAIL-003`, `FR-BOOK-004` | Functional / Black-Box (BVA & State) | Synthetic approved artisan with 7-day `08:00–17:00` slots | Overlapping Monday slots (`08:00–12:00` & `11:00–15:00`), past date `2020-01-15`, future exclusion, duplicate exclusion, overlapping & adjacent bookings | 1. Add future + duplicate exclusion (`201`/`409`) & check `isDayOff`. 2. Submit past date exclusion (`400`). 3. Submit overlapping weekly slots (`400`). 4. Book on excluded/past/outside-hours (`400`), overlapping (`409`), adjacent (`201`). | Excluded/past/outside/overlap-weekly → `400`; duplicate exclusion/booking overlap → `409`; adjacent booking → `201` | 3/5 passed; **2 FAILED:** past exclusion `2020-01-15` accepted (`201`) & overlapping weekly slots accepted (`200`). Double-booking (`409`) & adjacent (`201`) passed | **`FAIL`** | `EV-FUNC-01` | **`DEF-010`**, **`DEF-012`** *(Confirmed)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-006` | Booking pricing (`HOURLY`/`FIXED`), role guard, phone masking, full lifecycle transitions, cancellation, & soft-delete | `FR-BOOK-001`..`008` | Functional / Black-Box (State Transition) | Synthetic approved HOURLY & FIXED artisans + CLIENT on `seng8325_test.db` | 3-hr FIXED (`25,000` RWF), artisan booking attempt (`403`), `PENDING→ACCEPTED→IN_PROGRESS→COMPLETED`, illegal skip `ACCEPTED→COMPLETED`, client `IN_PROGRESS` & post-`COMPLETED` cancel, `DELETE` soft-delete | 1. Verify FIXED pricing & artisan `403`. 2. Verify `PENDING` phone `null`, accept unmasks phone, test illegal skips/cancels (`400`), complete booking. 3. Cancel & soft-delete (`DELETE` → `404`). | Exact server pricing, masking, role-governed state machine, terminal immutability, & soft-delete `404` | 3/3 automated tests passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-007` | Simulated MTN MoMo/Airtel/Cash payments, carrier mismatch, failure simulation, amount tampering, & double-pay guard | `FR-PAY-001`..`004` | Functional / Black-Box (Decision Table) | Synthetic bookings in `ACCEPTED` and `COMPLETED` states | Premature payment, `MTN_MOMO` + Airtel `072` mismatch, `...000` failure suffix, tampered `amount: 1`, valid retry, repeat payment, `CASH` + client/artisan confirm | 1. Initiate before `COMPLETED` (`400`). 2. Test carrier mismatch & `...000` failure (`400`). 3. Pay with tampered `amount: 1` (`200 PAID`, `30,000` RWF) & retry (`400`). 4. Test two-step `CASH` & `/api/payments`. | Premature/mismatch/failure/double-pay → `400`; valid → `200 PAID` using `agreedPrice`; cash confirm artisan-only (`403`/`200`) | Phase 2A baseline: `3/3` passed (`EV-FUNC-01`). *Post-Phase 3 targeted rerun note:* `2/3` passed; subtest 1 hit HTTP `429` at line `233` (`postCompleteChat` fired `< 500 ms` after `FT-008` message, triggering `FR-CHAT-001` rate limiter — requires spaced rerun in Phase 4) | **`PASS`** *(Baseline; spaced rerun pending)* | `EV-FUNC-01` | None *(test timing note)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-008` | In-app booking chat permissions, status gating, XSS escaping, `ADMIN` read-only, & mark-read | `FR-CHAT-001`, `FR-CHAT-002` | Functional / Black-Box (State & Security) | Synthetic booking across `PENDING`, `ACCEPTED`, `COMPLETED`; outsider; `ADMIN` | `<script>alert("xss")</script> Hello artisan`, outsider JWT, `ADMIN` JWT | 1. Post while `PENDING` (`400`). 2. Post as outsider/ADMIN (`403`). 3. Post XSS payload while `ACCEPTED` (`201`, escaped). 4. Admin GET (`isReadOnly: true`), mark-read (`200`), post after `COMPLETED` (`400`). | Exact state/role gating, HTML entity escaping (`&lt;script&gt;`), ADMIN read-only, mark-read `200` | Phase 2A baseline `1/1` & post-Phase 3 rerun `1/1` passed cleanly; isolated `CANCELLED` booking check confirmed `GET`/`POST` return `400` (`FR-CHAT-001..002`, `BR-13`) | **`PASS`** | `EV-FUNC-01` | `DEF-015` *(UI aligned; retested locally)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-009` | Review eligibility (`COMPLETED`-only), uniqueness, single artisan reply, & admin hide zero-division rating recalc | `FR-REV-001`..`003` | Functional / Black-Box (State & BVA) | Synthetic artisan with `0` prior reviews; `PENDING` & `COMPLETED` bookings | Premature review, 5-star valid review, duplicate review, artisan reply & duplicate reply, admin hide (`isHidden: true`) & unhide | 1. Review `PENDING` booking (`400`). 2. Submit valid review (`201`, `5.0/1`) & duplicate (`400`). 3. Post single reply (`200`) & duplicate (`400`). 4. Admin hide (`0.0/0`) & unhide (`5.0/1`). | Premature/duplicate → `400`; valid → `201`; hide sole review safely sets `0.0 / 0`; unhide restores `5.0 / 1` | Phase 2A baseline `2/2` & post-Phase 3 rerun `2/2` passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `FT-010` | Admin RBAC, platform stats, unmasked 16-digit NID queue, artisan/cert verify, user suspension, & category delete rules | `FR-ADMIN-001`..`003`, `FR-CAT-002`, `FR-CAT-003` | Functional / Black-Box (RBAC, BVA, & State) | Synthetic category, pending artisan + cert, client, & seeded `ADMIN` | Unauth/CLIENT/ARTISAN tokens; short vs valid `rejectionReason`; self-suspend attempt; linked vs unused category | 1. Verify `401`/`403` on `/api/admin/*`. 2. Verify KPIs & unmasked NID `1199660012345678`. 3. Reject short (`400`), reject valid (`200`), approve artisan & cert (`200`). 4. Self-suspend (`400`), suspend artisan (hidden in search), category soft-deactivate vs hard-delete. | All RBAC, NID access, reason bounds, suspension visibility, & smart category deletion rules enforced | 5/5 automated tests passed cleanly | **`PASS`** | `EV-FUNC-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `IT-001` | Auth middleware → controller → SQLite `User` persistence (profile update, password rotation, mid-session JWT revocation) | `FR-AUTH-006`, `FR-AUTH-008`, `FR-USER-002`, `FR-USER-003` | Integration / Bottom-Up Interface | Ephemeral Express app + Prisma ORM bound to `seng8325_test.db` | Synthetic client profile patch, wrong/valid password change, unexpired JWT of mid-session deactivated user | 1. `PATCH /api/auth/me` & `POST /api/auth/change-password` (wrong `400`, valid `200`, old pw `401`, new pw `200`). 2. Deactivate user while holding valid JWT & call `/api/auth/me`. | Persistence verified end-to-end; unexpired JWT immediately rejected (`403`) after DB deactivation | 2/2 automated integration tests passed cleanly | **`PASS`** | `EV-INT-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `IT-002` | Transactional concurrent booking race (`Promise.all`), notifications lifecycle, & real Prisma `P2002`/`P2025`/`P2003` error mapping | `FR-BOOK-004`, `FR-NOTIF-001`, `NFR-REL-001` | Integration / Transaction & Interface | Ephemeral Express app + Prisma ORM bound to `seng8325_test.db` | 2 simultaneous overlapping `POST /api/bookings`; cross-user & owner notification reads; real Prisma `P2002`, `P2025`, `P2003` errors passed to `errorHandler` | 1. Send simultaneous overlapping bookings (`Promise.all`). 2. Verify notification creation, cross-user `404`, single & bulk `read-all`. 3. Trigger real Prisma `P2002`/`P2025`/`P2003` against `seng8325_test.db` and assert `errorHandler` returns `409`/`404`/`400`. | Exactly `[201, 409]` under concurrency; notifications accurate; `errorHandler` maps `P2002→409`, `P2025→404`, `P2003→400` | 2/2 automated integration tests passed cleanly | **`PASS`** | `EV-INT-01` | None | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `IT-003` | Payment ledger `onDelete: Restrict` (`IT-003a`) & cross-component defect probes (`IT-003b` `DEF-002`, `IT-003c` `DEF-003`, `IT-003d` `DEF-006`) | `FR-PAY-005`, `FR-BOOK-007`, `FR-CAT-001`, `FR-BOOK-008` | Integration / Data-Flow & Security | Ephemeral Express app + Prisma ORM bound to `seng8325_test.db` | Paid booking FK delete attempt; `PENDING` booking `/payment` GET; Admin `GET /categories?includeInactive=true`; soft-deleted booking `/payment` GET | 1. Verify `prisma.booking.delete` on paid booking throws `P2003`. 2. Assert pending `/payment` masks artisan phone. 3. Assert admin `?includeInactive=true` includes deactivated category. 4. Assert soft-deleted `/payment` returns `404`. | FK `P2003` enforced; phone masked (`null`); inactive category returned; soft-deleted secondary route returns `404` | `IT-003a` **PASSED** (`P2003` confirmed); **`IT-003b/c/d` FAILED** (`EV-INT-01`) — genuinely confirming `DEF-002`, `DEF-003`, and `DEF-006`. *(Phase 4A: `DEF-002` fixed in `payment.controller.js`, pending formal database-backed retest.)* | **`FAIL`** | `EV-INT-01` | **`DEF-002`** *(Phase 4A fixed, pending retest)*, **`DEF-003`**, **`DEF-006`** *(Open)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |

---

## 3. Overall System & Non-Functional Test Cases (Phase 3 — Executed 16 December 2026) & Planned Regression (`NOT RUN`)

All 4 Phase 3 cases (`ST-001`, `ST-002`, `NFT-001`, `NFT-002`) were executed on 16 December 2026 using the live browser application at `http://localhost:5174` (proxied to `http://localhost:5001` / `seng8325_dev.db`) and isolated `npm run test:nonfunctional` (`seng8325_test.db`). Regression (`RG-001`) remains **`NOT RUN`**.

| Test case ID | Title / objective | Requirement reference | Testing level / technique | Preconditions | Test data | Steps (summary) | Expected result | Actual result | Status | Evidence ref | Defect ref | Tester / date |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ST-001` | End-to-end browser workflow: Client registration, artisan discovery, booking, artisan accept, chat, completion, simulated payment, review, & artisan notification navigation | `FR-AUTH-001`, `FR-USER-002/003`, `FR-SEARCH-001/003`, `FR-BOOK-001..005`, `FR-CHAT-001`, `FR-PAY-001`, `FR-REV-001`, `FR-NOTIF-001` | Overall System / E2E Browser (`http://localhost:5174`) | Live Testing servers (`localhost:5174` + `localhost:5001`) | Synthetic client `st001.e2e.client@test.umurava.rw`, seeded approved artisan `jeanluc.habimana@umurava.rw`, booking `#UMR-2026-LKM2DOX` (`2026-12-22 09:00–11:00`, `30,000` RWF), MTN `0788123456`, 5-star review | 1. Register client & inspect dashboard UI. 2. Search Gasabo & verify public privacy. 3. Book slot. 4. As Artisan: accept, send chat, start & complete job. 5. As Client: pay MTN MoMo & submit 5★ review. 6. As Artisan: click notification bell item. | Seamless UI/API/DB workflow: chat displays sent message, payment modal shows receipt, review modal confirms & closes, artisan notification opens Artisan dashboard, profile/password controls accessible | Backend/DB persisted every step cleanly (`COMPLETED`, `PAID 30,000 RWF`, `5★` review, `1` message); **UI FAILED** on all 3 modals (`DEF-001`), artisan notification routed to client-only `/dashboard` causing `"Access Restricted"` (`DEF-005`), and client profile/password UI absent (`DEF-007`). *Post-Phase 3:* `DEF-001` (Chat), `DEF-014` (`Details` `X` icon), and `DEF-015` (`CANCELLED` chat UI) remediated & locally verified (`EV-UI-09`, `EV-UI-10`); Phase 4A fixed remaining `DEF-001` modals/cash confirmation in code (pending formal retest). | **`FAIL`** *(Baseline; Phase 4A retest pending)* | `EV-ST001-01`..`09`, `EV-UI-09`..`10` | **`DEF-001`** *(Partial retest / Phase 4A pending)*, **`DEF-005`**, **`DEF-007`**, **`DEF-014`** *(Retested locally)*, **`DEF-015`** *(Retested locally)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `ST-002` | End-to-end browser workflow: Artisan registration (`PENDING` hidden), Admin verification queue inspection & approval, & public discovery | `FR-AUTH-002`, `FR-ADMIN-001`, `FR-ADMIN-002`, `FR-SEARCH-001` | Overall System / E2E Browser (`http://localhost:5174`) | Live Testing servers (`localhost:5174` + `localhost:5001`) | Synthetic artisan `st002.e2e.welder@test.umurava.rw` (`4` yrs, `18,000` RWF `HOURLY`, NID `1199550012345678`, `Kicukiro`), seeded `admin@umurava.rw` | 1. Register artisan & confirm hidden on `/search` while `PENDING`. 2. Login as Admin → open Verification Queue & inspect card fields. 3. Approve artisan. 4. Search `"Synthetic E2E Welder"` in `Kicukiro` on `/search`. | Pending hidden; Admin sees NID, `4 yrs`, `18,000 RWF / hr`; approval succeeds; approved artisan appears publicly | Pending exclusion, unmasked NID (`1199550012345678`), approval (`200`), and post-approval public discovery **PASSED**; **UI FAILED** on Admin queue card rendering blank `"Experience & Rate: yrs • RWF /"` (`DEF-004`) | **`FAIL`** | `EV-ST002-01`..`04` | **`DEF-004`** *(Open)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `NFT-001` | Non-functional Security & Privacy audit (Helmet headers, CORS whitelist, JWT tampering/expiry, RBAC isolation, & PII masking) | `NFR-SEC-001`, `FR-BOOK-007`, `FR-SEARCH-003` | Overall System / Non-Functional (Security) | Ephemeral Express app on `seng8325_test.db` (`npm run test:nonfunctional`) | Valid/bad CORS origins, missing/malformed/tampered/expired JWTs, CLIENT/ARTISAN tokens on `/api/admin/*`, public search, `PENDING` booking `/payment` | 1. Inspect Helmet & CORS headers. 2. Test 4 invalid JWT scenarios + RBAC `403`. 3. Verify public search PII redaction. 4. Audit `GET /api/bookings/:id/payment` on `PENDING` booking. | Security headers & CORS enforced; invalid JWTs `401`; RBAC `403`; zero PII leakage across all endpoints | Headers, CORS, JWT (`401`), RBAC (`403`), and public PII suppression **PASSED** (`2/3`); **SECURITY FAIL** on `GET /api/bookings/:id/payment` exposing personal phone `"+250790073390"` on `PENDING` booking (`DEF-002`). *(Phase 4A: `DEF-002` & `JWT_SECRET` hardening implemented in code, pending formal retest.)* | **`FAIL`** *(Baseline; Phase 4A retest pending)* | `EV-NFT-01` | **`DEF-002`** *(Phase 4A fixed, pending retest)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `NFT-002` | Non-functional Performance, Reliability, Data Integrity, Recovery, Compatibility, Usability, & Accessibility evaluation | `NFR-PERF-001`, `NFR-AVAIL-001`, `NFR-REL-001`, `NFR-INT-001`, `NFR-COMP-001`, `NFR-USA-001`, `NFR-ACC-001` | Overall System / Non-Functional (Multi-Attribute) | Live servers (`5001`/`5174`) + `seng8325_test.db` on documented Windows i5-6200U workstation | `30×` sequential calls on 4 endpoints, `20×` concurrent `/artisans`, `50×` repeated reads, malformed JSON, payment fail→retry, `1280×800` & `360×800` viewports, modal ARIA check | 1. Measure sequential & concurrent API latencies. 2. Run 50-call reliability & malformed-JSON/payment-failure recovery tests. 3. Inspect desktop/mobile overflow & modal ARIA attributes. | Latencies within SRS targets (`< 50 ms` health, `< 500 ms` read, `< 2000 ms` concurrent); `0` errors; clean recovery; `0` overflow; clear UI feedback & accessible modals | Performance (`p95`: `10.30 ms` health, `21.50 ms` artisans, `242.06 ms` 20× concurrent on small local SQLite dev DB), Reliability (`50/50`), Data Integrity, Recovery, & Mobile Compatibility (`360×800`, `0` overflow) **PASSED**; **Usability & Accessibility FAILED** (`DEF-001`, `DEF-004`, `DEF-005`, `DEF-007`, plus `DEF-013` limited to modal `role="dialog"`/`aria-modal` checks — not a full WCAG audit) | **`FAIL`** | `EV-NFT-01`, `EV-NFT-02`, `EV-NFT002-01`..`02`, `EV-ST001-01/02/05/07/08/09`, `EV-ST002-02` | **`DEF-001`**, **`DEF-004`**, **`DEF-005`**, **`DEF-007`**, **`DEF-013`** *(Limited ARIA check)* | GAKURU Libenz (`25947`) / 16 Dec 2026 |
| `RG-001` | Retest confirmed defects after approved fixes and run regression suite across dependent workflows | Affected FRs & NFRs | Retesting & Regression Testing | Approved fixes applied on `testing/seng-8325-group-e` | Failed test cases + previously passing unit/functional/integration/system suites | 1. Re-run originally failed test cases (retesting). 2. Re-run full unit + functional + integration + system suites (regression). 3. Compare baseline vs post-fix results. | Confirmed fixes pass retest; zero regressions introduced in previously passing tests | — | **`NOT RUN`** | — | — | — |

---

## 4. Reconciled Execution Tally Summary (Pre-RG-001 Baseline)

- **Catalogue-Level Totals (`32` Planned IDs):** `31` Executed (`23` Passed, `8` Failed, `0` Blocked; **`74.19%`** executed pass rate) + **`1` Not Run (`RG-001`)**.
- **Automated `node:test` Totals (`15` test files, Phases 1, 2 & 3B):** **`118` Executed (`110` Passed, `8` Failed, `0` Skipped; `93.22%`)** — Unit `72/73`, Functional `29/32`, Integration `5/8`, Non-Functional `4/5`.
- **Interactive Browser E2E System Cases (Phase 3A — Counted Separately):** **`2` Executed (`ST-001`, `ST-002` → `0` Passed, `2` Failed)** backed by **`15` original Phase 3 PNG screenshots** plus **`18` read-only / post-fix UI evidence screenshots (`EV-UI-01`..`18`, `33` PNG screenshots total)**.
- **Post-Phase 3 & Phase 4A Remediation Summary:** `DEF-001` (Chat), `DEF-014`, and `DEF-015` were remediated and verified locally (`EV-UI-09`, `EV-UI-10`, plus `CANCELLED` HTTP `400` API check; `FT-008` `1/1`, `FT-009` `2/2`, `FT-007` `2/3` due to `429` rate-limit spacing). Phase 4A fixes (`DEF-001` Payment/Review/Cash, `DEF-002` phone masking, and `JWT_SECRET` fail-closed handling) are **implemented in code and pending formal retesting and `RG-001` regression**.
- **Evidence & Database Reconciliation:** All **`40`** evidence artifacts (`7` logs/reports/metrics + `33` PNG screenshots) are verified present and indexed in `testing/TEST_EXECUTION_WORKBOOK.md` Section 8. Complete database SHA-256 history and exact record inventories for `seng8325_dev.db` (`4998FB59...`) and `seng8325_test.db` (`ABAB07E4...`) are reconciled in `testing/TEST_EXECUTION_WORKBOOK.md` Appendix C.
