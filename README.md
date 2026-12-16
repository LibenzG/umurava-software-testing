# Umurava — Community Skilled Labor & Artisan Booking System

- **Institution:** Adventist University of Central Africa (AUCA) — Kigali, Rwanda
- **Faculty / Programme:** Faculty of Information Technology — BSc in Information Technology (Major: Software Engineering)
- **Course:** SENG 8325 — Software Testing
- **Group:** Group E
- **Student:** Gakuru Libenz (Student ID: `25947`)
- **Repository Branch:** `testing/seng-8325-group-e`

---

## 1. Project Overview

**Umurava** is a full-stack community skilled-labor and artisan booking web application tailored to the Rwandan context. It connects clients across Rwanda's 30 administrative districts with verified local artisans (electricians, plumbers, carpenters, tailors, masons, painters, and welders).

This repository (`umurava-software-testing`, branch `testing/seng-8325-group-e`) is the dedicated **SENG 8325 Software Testing** coursework workspace, isolated from the separate Software Modeling repository. It contains the full-stack application under test, the IEEE Software Requirements Specification (SRS v1.0), the submitted Software Test Plan, automated Node.js (`node:test`) unit/functional/integration/non-functional test suites, V8 white-box coverage reports, execution workbooks, defect records, browser evidence screenshots, and the Final Software Testing Report.

### Core System Capabilities Under Test
- **Authentication & Role-Based Access Control (RBAC):** `CLIENT`, `ARTISAN`, and `ADMIN` roles; `bcryptjs` (10 rounds) hashing; `HS256` JWT authentication with fail-closed `JWT_SECRET` configuration (`backend/src/config/jwt.js`) and live database deactivation checks.
- **Artisan Onboarding & Verification:** Trade profiles, up to 10 portfolio images (`<= 5 MB`), vocational certificates (`PDF`/`JPG`/`PNG`), 16-digit Rwandan National ID masking (`1199*********678`) outside `/api/admin/artisans`, and Admin approve/reject queues.
- **Availability & Double-Booking Prevention:** Weekly recurring schedules, single-day date exclusions, free-window interval subtraction (`utils/availability.js`), and ACID `prisma.$transaction` overlap prevention (`newStart < existingEnd AND newEnd > existingStart`).
- **Booking Lifecycle & Simulated Payments:** Server-computed integer `RWF` pricing (`HOURLY`/`FIXED`, `0 RWF` platform fee), state transitions (`PENDING` → `ACCEPTED` → `IN_PROGRESS` → `COMPLETED` / `DECLINED` / `CANCELLED`), and locally simulated MTN Mobile Money (`078`/`079`), Airtel Money (`072`/`073`), and Cash on Completion settlements. *(No live telecom gateway or real money transfer is integrated.)*
- **In-App Messaging, Reviews & Administration:** Booking-scoped XSS-escaped chat (`ACCEPTED`/`IN_PROGRESS` send; `COMPLETED`/`ADMIN` read-only), 1–5 star verified reviews with atomic rating recalculation, user-scoped notifications, and Admin management dashboards.

---

## 2. Architecture & Technology Stack

- **Backend Architecture:** Modular **Express Route → Middleware → Controller → Prisma ORM** (ES Modules, 53 REST endpoints across 12 SQLite Prisma models; no separate service/repository layer).

| Layer | Technologies & Verified Versions |
| :--- | :--- |
| **Backend Runtime & API** | Node.js `v22.20.0` (requires `>= 18.x`), Express `4.21.1` |
| **Database & ORM** | SQLite via Prisma ORM `5.22.0` (`12` models) |
| **Security & Validation** | `jsonwebtoken` `9.0.2`, `bcryptjs` `2.4.3`, `helmet` `8.3.0`, `cors` `2.8.5`, `express-rate-limit` `8.7.3`, `zod` `3.23.8`, `multer` `1.4.5-lts.1` |
| **Frontend SPA** | React `18.3.1`, Vite `5.4.21`, React Router `6.28.0`, Tailwind CSS `3.4.15`, Axios `1.7.7`, Lucide React `0.460.0` |
| **Automated Testing & Coverage** | Node.js built-in test runner (`node:test`), `node:assert/strict`, native V8 coverage (`--experimental-test-coverage`) |

---

## 3. Prerequisites & Local Setup

### Prerequisites
- **Node.js** `v20+` (verified on `v22.20.0`, which provides built-in `node:test`, `--env-file`, and V8 coverage)
- **npm** `v9+` (verified on `v10.9.3`)

### Step 1 — Clone the Repository & Select Branch
```bash
git clone https://github.com/LibenzG/umurava-software-testing.git
cd umurava-software-testing
git checkout testing/seng-8325-group-e
```

### Step 2 — Configure Isolated Environment Files
Never commit `.env`, `.env.test`, or `*.db` files (all are excluded in `.gitignore`). Create your local files from `backend/.env.example`:

1. **Development environment (`backend/.env`):** Copy `backend/.env.example` to `backend/.env` and set a strong local `JWT_SECRET`:
   ```env
   PORT=5001
   NODE_ENV=development
   DATABASE_URL="file:./seng8325_dev.db"
   JWT_SECRET="replace_with_a_strong_local_dev_secret"
   JWT_EXPIRES_IN="7d"
   CLIENT_URL="http://localhost:5174"
   ```
2. **Automated testing environment (`backend/.env.test`):** Create `backend/.env.test` pointing exclusively to the disposable test database (`seng8325_test.db` — enforced fail-closed by `backend/tests/helpers/testDbGuard.js`):
   ```env
   PORT=5002
   NODE_ENV=test
   DATABASE_URL="file:./seng8325_test.db"
   JWT_SECRET="replace_with_a_strong_local_test_secret"
   JWT_EXPIRES_IN="7d"
   CLIENT_URL="http://localhost:5174"
   ```

### Step 3 — Install Dependencies & Initialize Databases
```bash
# Backend setup
cd backend
npm install
npx prisma generate
npx prisma db push
node prisma/seed.js

# Initialize disposable test database separately
# (PowerShell)
$env:DATABASE_URL="file:./seng8325_test.db"; npx prisma db push; node prisma/seed.js; Remove-Item Env:DATABASE_URL

# Start backend dev server on http://localhost:5001
npm run dev
```

In a second terminal:
```bash
cd frontend
npm install
# Start Vite dev server on http://localhost:5174
npm run dev
```

Open `http://localhost:5174` in a modern browser.

---

## 4. Synthetic Local Demo Accounts

> **Security & Academic Scope Notice:** All credentials below are **100% synthetic demonstration accounts** seeded locally into SQLite by `backend/prisma/seed.js` exclusively for AUCA coursework evaluation. They do not correspond to real individuals and provide zero access to any external, cloud, or production service.

All seeded local accounts share the synthetic password defined in `backend/prisma/seed.js`: `Password123!`

| Role | Full Name | Email | District / Trade | Seeded Status |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | System Administrator | `admin@umurava.rw` | Kigali | Active Administrator |
| **ARTISAN** | Jean-Luc Habimana | `jeanluc.habimana@umurava.rw` | Gasabo • Electrical Installation & Repair | `APPROVED` (`15,000 RWF/hr`) |
| **ARTISAN** | Divine Uwase | `divine.uwase@umurava.rw` | Nyarugenge • Tailoring & Fashion Design | `APPROVED` (`25,000 RWF fixed`) |
| **ARTISAN** | Patrick Mugisha | `patrick.mugisha@umurava.rw` | Kicukiro • Plumbing & Pipe Fitting | `APPROVED` (`12,000 RWF/hr`) |
| **ARTISAN** | Sandrine Mutoni | `sandrine.mutoni@umurava.rw` | Gasabo • House Painting & Wall Finishing | `APPROVED` (`10,000 RWF/hr`) |
| **ARTISAN** | Eric Nshimyumuremyi | `eric.nshimyumuremyi@umurava.rw` | Kicukiro • Welding & Metal Fabrication | `PENDING` (Admin queue demo) |
| **CLIENT** | Aline Mutesi | `aline.mutesi@gmail.com` | Kigali | Active Client |
| **CLIENT** | Christian Kwizera | `christian.kwizera@gmail.com` | Kigali | Active Client |
| **CLIENT** | Grace Ingabire | `grace.ingabire@gmail.com` | Kigali | Active Client |

*(In local development mode `import.meta.env.DEV`, `/login` renders one-click demo autofill pills for Client, Artisan, and Admin.)*

---

## 5. Running the SENG 8325 Automated Test Suites

All official SENG 8325 test scripts run via `backend/package.json` using `--env-file=.env.test` and fail-closed database isolation (`backend/tests/helpers/testDbGuard.js`), targeting **only** `seng8325_test.db` (never `seng8325_dev.db`).

```bash
cd backend

# Phase 1: Pure Unit / White-Box Tests (73 tests; zero Prisma/DB imports)
npm run test:unit

# Phase 1: White-Box V8 Line, Branch & Function Coverage across 20 pure modules
npm run test:coverage

# Phase 2A: Functional / Black-Box API Tests (32 tests; FT-001 to FT-010)
npm run test:functional

# Phase 2B: Integration Tests (8 tests; IT-001 to IT-003, incl. Prisma P2002/P2025/P2003)
npm run test:integration

# Phase 3B: Non-Functional Security, Performance, Reliability & Recovery Tests (5 tests)
npm run test:nonfunctional
```

> **Warning on Legacy Phase Scripts:** `backend/src/test_phase1.js` through `backend/src/test_phase6.js` are historical development verification scripts retained for auditability only. They are **excluded** from SENG 8325 execution because they target `DATABASE_URL` directly without the `testDbGuard.js` safeguard.

### Production Frontend Build
```bash
cd frontend
npm run build
```

---

## 6. Software Testing Documentation & Evidence Overview

### Primary Academic Deliverables
- **Final Software Testing Report (Word):** `testing/UMURAVA_FINAL_SOFTWARE_TESTING_REPORT_GAKURU_LIBENZ_25947.docx`
- **Final Software Testing Report (PDF):** `testing/UMURAVA_FINAL_SOFTWARE_TESTING_REPORT_GAKURU_LIBENZ_25947.pdf`
- **Master Test Case Catalogue (Appendix A):** `testing/MASTER_TEST_CASE_CATALOGUE.md`
- **Test Execution Workbook, Defect Register, Evidence Register, & RTM:** `testing/TEST_EXECUTION_WORKBOOK.md`
- **Submitted Software Test Plan (v1.0):** `docs/Umurava_Software_Test_Plan_GAKURU_Libenz_25947.pdf`
- **Authoritative IEEE SRS (v1.0):** `docs/Umurava_Software_Requirements_Specification_v1.0.docx` *(authoritative baseline; supersedes older `docs/SRS.md` draft)*
- **Pre-Testing System Audit & Static Defect Reference:** `docs/UMURAVA_COMPLETE_SYSTEM_AUDIT.md`, `docs/UMURAVA_SRS_TRACEABILITY_AND_DEFECTS_REFERENCE.md`

### Repository Structure
```text
UMURAVA-SENG8325-GroupE/
├── README.md                                                      # Public SENG 8325 project & testing guide
├── .gitignore                                                     # Excludes .env*, *.db, uploads/*, dist/, node_modules/
├── docs/
│   ├── Umurava_Software_Requirements_Specification_v1.0.docx      # Authoritative IEEE SRS v1.0 (47 FRs, 10 NFRs)
│   ├── Umurava_Software_Test_Plan_GAKURU_Libenz_25947.pdf         # Submitted SENG 8325 Software Test Plan
│   ├── UMURAVA_COMPLETE_SYSTEM_AUDIT.md                           # Pre-testing technical system audit
│   ├── UMURAVA_SRS_TRACEABILITY_AND_DEFECTS_REFERENCE.md          # Pre-execution RTM & static defect baseline
│   └── {API_DOCUMENTATION,ER_DIAGRAM,UML_DIAGRAMS,IMAGE_CREDITS,SRS}.md
├── testing/
│   ├── UMURAVA_FINAL_SOFTWARE_TESTING_REPORT_GAKURU_LIBENZ_25947.docx
│   ├── UMURAVA_FINAL_SOFTWARE_TESTING_REPORT_GAKURU_LIBENZ_25947.pdf
│   ├── MASTER_TEST_CASE_CATALOGUE.md                              # 32 Appendix A test cases
│   ├── TEST_EXECUTION_WORKBOOK.md                                 # Worksheets, Coverage, Defects, Evidence, RTM, Env
│   └── evidence/
│       ├── EV-UNIT-01-execution-log.txt                           # Phase 1 Unit TAP log (72/73 pass)
│       ├── EV-COV-UNIT-01-coverage-report.txt & .lcov             # V8 coverage (96.83% line, 97.14% branch, 100% fn)
│       ├── EV-FUNC-01-execution-log.txt                           # Phase 2A Functional TAP log (29/32 pass)
│       ├── EV-INT-01-execution-log.txt                            # Phase 2B Integration TAP log (5/8 pass)
│       ├── EV-NFT-01-execution-log.txt & EV-NFT-02-*.json         # Phase 3B Non-functional log & latency metrics
│       └── screenshots/                                           # Authentic before-fix & read-only UI screenshots (PNG)
├── backend/
│   ├── .env.example                                               # Safe environment template
│   ├── prisma/                                                    # schema.prisma, migrations/, seed.js (SQLite DBs gitignored)
│   ├── src/                                                       # Express routes, middleware, controllers, validators, config
│   └── tests/                                                     # 15 node:test suites + 3 test isolation/harness helpers
└── frontend/
    └── src/                                                       # React + Vite + Tailwind SPA
```

---

## 7. Summary of Recorded Testing Baseline

- **Automated `node:test` Suites (Phases 1–3B, `15` files):** `118` executed → **`110` Passed, `8` Failed, `0` Skipped (`93.22%`)**; V8 pure-module coverage **`96.83%` Lines / `97.14%` Branches / `100.00%` Functions**.
- **Interactive Browser E2E System Cases (Phase 3A, counted separately):** `2` executed (`ST-001`, `ST-002` → `0` Passed, `2` Failed due to UI defects), backed by `15` original before-fix PNG screenshots plus read-only UI evidence screenshots.
- **Defect Remediation & Regression Status:** Targeted fixes for `DEF-001` (Chat, Payment, Review, Cash Confirmation), `DEF-002` (pending-booking phone masking), `DEF-014` (`X` icon crash), `DEF-015` (`CANCELLED` booking chat visibility), and `JWT_SECRET` hardening are implemented locally. Formal Phase 4A retesting and full Regression (`RG-001`) remain **`NOT RUN`** pending final approval; see `testing/TEST_EXECUTION_WORKBOOK.md` and the Final Software Testing Report for complete defect statuses and limitations.
