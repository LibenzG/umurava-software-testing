# Umurava: Community Skilled Labor & Artisan Booking System

**Institution:** Adventist University of Central Africa (AUCA) — Kigali, Rwanda  
**Academic Context:** Software Modeling Course Project  
**Course:** Software Modeling & Architecture (Academic Year 2026)  

---

## 1. Project Overview
**Umurava** is a modern, community-centered skilled labor and artisan booking platform tailored specifically for the Rwandan context. It bridges the gap between informal-economy artisans (electricians, plumbers, carpenters, tailors, masons, painters, and welders) and households or businesses seeking verified, reliable services.

### Core Capabilities
- **Artisan Credential Verification:** TVET/RTB certificates and 16-digit Rwandan National IDs vetted by platform administrators.
- **Fair Pricing & Currency:** Transparent hourly and fixed rates in Rwandan Francs (RWF).
- **Concurrency & Double-Booking Guard:** Isolated database transactions enforcing interval overlap elimination (`newStart < existingEnd AND newEnd > existingStart`).
- **Simulated Mobile Money Settlements:** Native support for MTN Mobile Money, Airtel Money, and Cash on Completion with strict server-side amount enforcement.
- **In-App Messaging & Notifications:** Real-time polling chat threads per booking with XSS sanitization and single unread notification spam prevention.
- **Full Administration Portal:** Queue for pending artisan audits (with unmasked National ID access), certificate approvals/rejections, user account deactivation, category management, and review moderation.
- **Local Context & Representation:** Native coverage of all 30 Rwandan districts, valid Rwandan telecom prefix validation (`078`, `079`, `072`, `073`), and 100% authentic Black African representation across all imagery.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | Node.js, Express.js (REST API, ES Modules) |
| **Database & ORM** | SQLite via Prisma ORM (portable to PostgreSQL / MySQL) |
| **Authentication & Security** | JSON Web Tokens (JWT), bcryptjs (salt factor 10), Helmet, CORS, XSS sanitization |
| **Validation & Uploads** | Zod schemas, Multer (local disk storage in `/backend/uploads`) |
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS, Axios, Lucide Icons |
| **Architecture** | Controller-Service-Repository pattern, responsive mobile-first UI |

---

## 3. Prerequisites & Requirements

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Operating System**: Windows, macOS, or Linux

---

## 4. Setup & Installation

### Step 1: Clone or Navigate to the Repository
```bash
cd c:\Users\user\Desktop\UMURAVA-SENG8325-GroupE
```

### Step 2: Backend Setup
```bash
cd backend
npm install

# Push schema to SQLite database and generate Prisma Client
npx prisma db push

# Seed database with Rwandan categories, districts, artisans, clients, and bookings
node prisma/seed.js

# Start backend REST API server (runs on port 5001; uses isolated seng8325_dev.db)
npm run dev
```

### Step 3: Frontend Setup
In a new terminal:
```bash
cd frontend
npm install

# Start Vite development server (runs on port 5174)
npm run dev
```

Visit the application in your browser at `http://localhost:5174`.

---

## 5. Seeded Demo Accounts

All seeded demo accounts share the standard password: `Password123!`

| Role | Name | Email | District / Trade | Note |
|---|---|---|---|---|
| **ADMIN** | Jean-Claude Karasira | `admin@umurava.rw` | Kigali Head Office | Full access to Admin Console & Queues |
| **ARTISAN** | Divine Uwase | `divine.uwase@umurava.rw` | Gasabo • Electrician | Approved profile, 4.9★ rating |
| **ARTISAN** | Patrick Mugisha | `patrick.mugisha@umurava.rw` | Nyarugenge • Plumber | Approved profile, 4.8★ rating |
| **ARTISAN** | Eric Nshimyumuremyi | `eric.nshimyumuremyi@umurava.rw` | Kicukiro • Welder | **PENDING** in Admin Verification Queue |
| **CLIENT** | Aline Mutesi | `aline.mutesi@umurava.rw` | Gasabo (Kimironko) | Has active and past bookings |
| **CLIENT** | Christian Habimana | `christian.habimana@umurava.rw` | Nyarugenge (Nyamirambo) | Has completed booking with reviews |

> **Development Mode Notice:** When running in local development (`import.meta.env.DEV`), one-click quick login pills are rendered directly on the login page (`/login`) for instantaneous role switching during grading and demonstrations.

---

## 6. Running Automated Test Suites

UMURAVA includes comprehensive end-to-end and integration verification suites covering all 6 development phases:

```bash
cd backend

# Phase 1: Database schema, Rwandan districts, telephone normalizers, and seed data
node src/test_phase1.js

# Phase 2: Authentication, JWT issuance, password security, and RBAC authorization
node src/test_phase2.js

# Phase 3: Artisan profiles, search, filters, pricing, pagination, and portfolio uploads
node src/test_phase3.js

# Phase 4: Availability calendar, transactional overlap engine (double-booking guard)
node src/test_phase4.js

# Phase 5: In-app chat, simulated MTN/Airtel/Cash payments, and verified reviews
node src/test_phase5.js

# Phase 6: Admin verification queue, unmasked National ID, user management, and stats
node src/test_phase6.js
```

### Building Frontend for Production
```bash
cd frontend
npm run build
```

---

## 7. System Architecture & Directory Layout

```text
UMURAVA/
├── docs/                      # SRS, UML Diagrams (Mermaid), ER Diagrams, API Documentation
│   ├── SRS.md                 # IEEE-standard Software Requirements Specification
│   ├── UML_DIAGRAMS.md        # Use Cases, Class Diagram, Sequence Diagrams, Activity & State
│   ├── ER_DIAGRAM.md          # Relational Entity-Relationship Diagram and Data Dictionary
│   ├── API_DOCUMENTATION.md   # Complete REST API specification
│   └── IMAGE_CREDITS.md       # Visual audit confirming 100% Black African representation
├── backend/                   # Express REST API & Prisma ORM
│   ├── prisma/                # Schema, SQLite database, migrations, seed script
│   ├── src/
│   │   ├── config/            # Prisma client singleton, app configuration
│   │   ├── constants/         # 30 Rwandan districts, roles, statuses
│   │   ├── controllers/       # HTTP request handlers (admin, artisan, booking, chat, etc.)
│   │   ├── middleware/        # JWT auth, RBAC, Zod validation, uploads, error handling
│   │   ├── routes/            # REST API endpoints mounted under /api
│   │   ├── utils/             # Standardized responses, phone normalization, booking IDs
│   │   ├── validators/        # Zod validation schemas
│   │   └── test_phase*.js     # Automated test suites (Phases 1 through 6)
│   └── uploads/               # User avatars, portfolio images, verification certs
└── frontend/                  # React + Vite + Tailwind SPA
    └── src/
        ├── api/               # Centralized Axios API services
        ├── components/        # Reusable UI components (Navbar, Footer, Avatar, etc.)
        ├── context/           # AuthContext (JWT, session persistence, role routing)
        └── pages/             # Route-level views (Landing, Search, Detail, Dashboards, Admin)
```

---

## 8. Academic Project Information

- **Course:** Software Modeling & Architecture
- **Faculty:** Faculty of Information Technology, Adventist University of Central Africa (AUCA)
- **Location:** Kigali, Rwanda
- **Academic Year:** 2026
