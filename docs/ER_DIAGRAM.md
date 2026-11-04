# Umurava: Entity-Relationship (ER) Diagram & Data Dictionary

**Course:** Software Modeling & Architecture  
**Project:** Umurava, Community Skilled Labor & Artisan Booking System  
**Institution:** Adventist University of Central Africa (AUCA) — Kigali, Rwanda  
**Database:** Relational Model (SQLite in Development, portable to PostgreSQL/MySQL via Prisma ORM)  

---

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o| ARTISAN_PROFILE : "has profile"
    USER ||--o{ BOOKING : "places as client"
    USER ||--o{ REVIEW : "writes as client"
    USER ||--o{ MESSAGE : "sends"
    USER ||--o{ MESSAGE : "receives"
    USER ||--o{ NOTIFICATION : "receives"

    CATEGORY ||--o{ ARTISAN_PROFILE : "classifies"
    CATEGORY ||--o{ BOOKING : "categorizes"

    ARTISAN_PROFILE ||--o{ PORTFOLIO_IMAGE : "showcases"
    ARTISAN_PROFILE ||--o{ CERTIFICATE : "holds"
    ARTISAN_PROFILE ||--o{ AVAILABILITY_SLOT : "schedules"
    ARTISAN_PROFILE ||--o{ DATE_EXCLUSION : "excludes"
    ARTISAN_PROFILE ||--o{ BOOKING : "receives jobs"
    ARTISAN_PROFILE ||--o{ REVIEW : "receives feedback"

    BOOKING ||--o| PAYMENT : "financial settlement (1:1)"
    BOOKING ||--o| REVIEW : "feedback rating (1:1)"
    BOOKING ||--o{ MESSAGE : "conversation thread"

    USER {
        string id PK "UUID"
        string email UK "Unique email address"
        string passwordHash "Bcrypt hash"
        string fullName "Client / Artisan / Admin name"
        string phone UK "Rwandan format (+250...)"
        string role "CLIENT | ARTISAN | ADMIN"
        string avatarUrl "Profile image"
        boolean isActive "Account status"
        datetime deletedAt "Soft delete timestamp"
        datetime createdAt
        datetime updatedAt
    }

    CATEGORY {
        string id PK "UUID"
        string name UK "Trade name (e.g. Electrical)"
        string slug UK "URL slug"
        string description "Scope of trade"
        string icon "Lucide icon identifier"
        boolean isActive "Active catalog status"
        datetime createdAt
        datetime updatedAt
    }

    ARTISAN_PROFILE {
        string id PK "UUID"
        string userId FK "1:1 reference to User"
        string categoryId FK "Trade category reference"
        string bio "Artisan biography"
        int yearsOfExperience "Years active"
        string district "1 of 30 Rwandan districts"
        string sector "Administrative sector"
        string address "Street address / landmark"
        string priceType "HOURLY | FIXED"
        int startingPrice "Amount in RWF (no decimals)"
        string nationalIdNumber "16-digit Rwandan NID"
        string verificationStatus "PENDING | APPROVED | REJECTED"
        string verificationNotes "Admin notes"
        float averageRating "Calculated 0.0 - 5.0"
        int totalReviews "Total completed reviews"
        datetime createdAt
        datetime updatedAt
    }

    PORTFOLIO_IMAGE {
        string id PK "UUID"
        string artisanProfileId FK
        string imageUrl "Path or CDN URL"
        string title "Work item title"
        string caption "Description of craftsmanship"
        datetime createdAt
    }

    CERTIFICATE {
        string id PK "UUID"
        string artisanProfileId FK
        string title "Credential title"
        string fileUrl "PDF/Image upload path"
        string issuingOrg "e.g. RTB / IPRC"
        int issueYear "Issuance year"
        string verificationStatus "PENDING | APPROVED | REJECTED"
        string rejectionReason
        datetime createdAt
        datetime updatedAt
    }

    AVAILABILITY_SLOT {
        string id PK "UUID"
        string artisanProfileId FK
        int dayOfWeek "0=Sun, 1=Mon ... 6=Sat"
        datetime specificDate "UTC date override"
        string startTime "HH:mm format"
        string endTime "HH:mm format"
        boolean isAvailable
        datetime createdAt
        datetime updatedAt
    }

    DATE_EXCLUSION {
        string id PK "UUID"
        string artisanProfileId FK
        datetime date "Excluded UTC Date"
        string reason "Reason for day off"
        datetime createdAt
    }

    BOOKING {
        string id PK "UUID"
        string bookingNumber UK "UMR-YYYY-XXXX"
        string clientId FK
        string artisanProfileId FK
        string categoryId FK
        string serviceDescription
        string jobAddress
        string district
        string sector
        datetime scheduledDate "UTC Date"
        string startTime "HH:mm"
        string endTime "HH:mm"
        float estimatedDurationHours
        int agreedPrice "Price in RWF"
        string status "PENDING | ACCEPTED | DECLINED | IN_PROGRESS | COMPLETED | CANCELLED"
        string cancellationReason
        string declinedReason
        datetime deletedAt "Soft delete"
        datetime createdAt
        datetime updatedAt
    }

    PAYMENT {
        string id PK "UUID"
        string bookingId FK "1:1 unique with Booking (onDelete: Restrict)"
        int amount "Amount in RWF (server-enforced)"
        string method "MTN_MOMO | AIRTEL_MONEY | CASH"
        string phoneNumber "Payer subscriber number"
        string transactionRef "MOMO-RW- / AIRTEL-RW- / CASH-RW-"
        string status "UNPAID | PENDING | PAID | FAILED | REFUNDED"
        string failureReason "Simulated failure message"
        boolean simulated "Simulated flag default true"
        datetime paidAt
        datetime failedAt
        datetime createdAt
        datetime updatedAt
    }

    REVIEW {
        string id PK "UUID"
        string bookingId FK "1:1 unique per completed booking"
        string clientId FK
        string artisanProfileId FK
        int rating "1 to 5 stars"
        string comment "Max 500 characters"
        string artisanReply "1 public reply by artisan"
        datetime artisanRepliedAt
        boolean isHidden "Admin moderation flag"
        string hiddenReason
        datetime createdAt
        datetime updatedAt
    }

    MESSAGE {
        string id PK "UUID"
        string bookingId FK
        string senderId FK
        string receiverId FK
        string content
        boolean isRead
        datetime createdAt
    }

    NOTIFICATION {
        string id PK "UUID"
        string userId FK
        string title
        string message
        string type "BOOKING_UPDATE | NEW_MESSAGE | PAYMENT_UPDATE | ACCOUNT_VERIFICATION | SYSTEM"
        string linkUrl
        boolean isRead
        datetime createdAt
    }
```

---

## 2. Integrity and Audit Guarantees

1. **Financial Preservation:** The `Payment` entity has foreign key constraint `onDelete: Restrict` on `bookingId`. Even if an admin performs administrative cleanup, completed financial transactions are permanently retained.
2. **Soft Deletions:** Both `User` and `Booking` include `deletedAt` and `isActive` fields, enabling full audit recovery and historical compliance.
3. **No Double Bookings:** Availability is confirmed by comparing time intervals `(newStart < existingEnd AND newEnd > existingStart)` inside database transactions before creating `PENDING`, `ACCEPTED`, or `IN_PROGRESS` bookings.
4. **Availability & Exclusions:** Weekly working hours are defined via `AvailabilitySlot`, while designated holidays, personal leaves, and equipment downtimes are governed by `DateExclusion`.
