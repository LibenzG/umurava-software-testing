# Umurava: UML Diagrams & Software Modeling Specifications

**Course:** Software Modeling & Architecture  
**Project:** Umurava — Community Skilled Labor & Artisan Booking System  
**Institution:** Adventist University of Central Africa (AUCA) — Kigali, Rwanda  

---

## 1. System Use Case Diagram

The use case diagram captures the interactions between the three primary actors (**Client**, **Artisan**, and **System Administrator**) and the core functional boundaries of the Umurava platform.

```mermaid
flowchart LR
    classDef actor fill:#0F5132,stroke:#093120,stroke-width:2px,color:#fff;
    classDef usecase fill:#F8FAFC,stroke:#0F5132,stroke-width:1.5px,color:#0F172A;
    classDef adminUsecase fill:#FEF3C7,stroke:#D97706,stroke-width:1.5px,color:#78350F;

    subgraph PlatformActors [System Actors]
        Client((Client / Umukiriya)):::actor
        Artisan((Artisan / Umukozi)):::actor
        Admin((Administrator)):::actor
    end

    subgraph UmuravaSystem [Umurava Platform Boundary]
        UC_Auth([Register & Authenticate]):::usecase
        UC_Search([Search & Filter Artisans]):::usecase
        UC_ViewProfile([View Artisan Profile & Portfolio]):::usecase
        UC_Book([Create Service Booking]):::usecase
        UC_CheckAvail([Check Availability & Conflicts]):::usecase
        UC_CancelBook([Cancel Booking]):::usecase
        UC_Pay([Simulate Mobile Money Payment]):::usecase
        UC_Review([Submit Verified 1-5 Star Review]):::usecase

        UC_ManageProfile([Manage Bio, Pricing & District]):::usecase
        UC_UploadCert([Upload TVET Certificate]):::usecase
        UC_ManageAvail([Configure Weekly Slots & Exclusions]):::usecase
        UC_RespondBooking([Accept or Decline Bookings]):::usecase
        UC_UpdateProgress([Update Job Status to In-Progress / Completed]):::usecase
        UC_Message([Exchange In-App Messages]):::usecase

        UC_AuditArtisans([Inspect Queue & Unmasked National ID]):::adminUsecase
        UC_ApproveArtisan([Approve or Reject Artisan Profile]):::adminUsecase
        UC_AuditCerts([Approve or Reject TVET Certificates]):::adminUsecase
        UC_ManageUsers([Search & Deactivate/Reactivate Users]):::adminUsecase
        UC_ManageCats([Manage Artisan Categories]):::adminUsecase
        UC_ModerateReviews([Moderate & Hide Inappropriate Reviews]):::adminUsecase
        UC_ViewMetrics([Inspect Platform Metrics & Simulated Volume]):::adminUsecase
    end

    Client --> UC_Auth
    Client --> UC_Search
    Client --> UC_ViewProfile
    Client --> UC_Book
    Client --> UC_CancelBook
    Client --> UC_Pay
    Client --> UC_Review
    Client --> UC_Message

    Artisan --> UC_Auth
    Artisan --> UC_ManageProfile
    Artisan --> UC_UploadCert
    Artisan --> UC_ManageAvail
    Artisan --> UC_RespondBooking
    Artisan --> UC_UpdateProgress
    Artisan --> UC_Message

    Admin --> UC_Auth
    Admin --> UC_AuditArtisans
    Admin --> UC_ApproveArtisan
    Admin --> UC_AuditCerts
    Admin --> UC_ManageUsers
    Admin --> UC_ManageCats
    Admin --> UC_ModerateReviews
    Admin --> UC_ViewMetrics

    UC_Book -.->|<<includes>>| UC_CheckAvail
    UC_Review -.->|<<extends>>| UC_Book
    UC_Pay -.->|<<extends>>| UC_Book
```

---

## 2. Domain & Data Architecture Class Diagram

This class diagram represents the structural architecture derived from our Prisma ORM entity domain model, documenting attributes, visibility, relationships, and multi-district relational associations.

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String passwordHash
        +String fullName
        +String phone
        +String role
        +String avatarUrl
        +Boolean isActive
        +DateTime deletedAt
        +DateTime createdAt
        +DateTime updatedAt
        +register()
        +login()
        +updateProfile()
        +softDelete()
    }

    class ArtisanProfile {
        +String id
        +String userId
        +String categoryId
        +String bio
        +Int yearsOfExperience
        +String district
        +String sector
        +String address
        +String priceType
        +Int startingPrice
        +String nationalIdNumber
        +String verificationStatus
        +String verificationNotes
        +Float averageRating
        +Int totalReviews
        +DateTime createdAt
        +DateTime updatedAt
        +updateBio()
        +setPricing()
        +recalculateRating()
    }

    class Category {
        +String id
        +String name
        +String slug
        +String description
        +String icon
        +Boolean isActive
        +DateTime createdAt
        +DateTime updatedAt
        +createCategory()
        +deactivate()
    }

    class AvailabilitySlot {
        +String id
        +String artisanProfileId
        +Int dayOfWeek
        +DateTime specificDate
        +String startTime
        +String endTime
        +Boolean isAvailable
        +DateTime createdAt
        +DateTime updatedAt
    }

    class DateExclusion {
        +String id
        +String artisanProfileId
        +DateTime date
        +String reason
        +DateTime createdAt
    }

    class Booking {
        +String id
        +String bookingNumber
        +String clientId
        +String artisanProfileId
        +String categoryId
        +String serviceDescription
        +String jobAddress
        +String district
        +String sector
        +DateTime scheduledDate
        +String startTime
        +String endTime
        +Float estimatedDurationHours
        +Int agreedPrice
        +String status
        +String cancellationReason
        +String declinedReason
        +DateTime deletedAt
        +DateTime createdAt
        +DateTime updatedAt
        +accept()
        +decline()
        +startWork()
        +complete()
        +cancel()
    }

    class Payment {
        +String id
        +String bookingId
        +Int amount
        +String method
        +String transactionRef
        +String status
        +DateTime paidAt
        +DateTime createdAt
        +DateTime updatedAt
        +processSimulatedMoMo()
    }

    class Review {
        +String id
        +String bookingId
        +String clientId
        +String artisanProfileId
        +Int rating
        +String comment
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Message {
        +String id
        +String bookingId
        +String senderId
        +String receiverId
        +String content
        +Boolean isRead
        +DateTime createdAt
    }

    class Notification {
        +String id
        +String userId
        +String title
        +String message
        +String type
        +String linkUrl
        +Boolean isRead
        +DateTime createdAt
        +markAsRead()
    }

    class PortfolioImage {
        +String id
        +String artisanProfileId
        +String imageUrl
        +String title
        +String caption
        +DateTime createdAt
    }

    class Certificate {
        +String id
        +String artisanProfileId
        +String title
        +String fileUrl
        +String issuingOrg
        +Int issueYear
        +String verificationStatus
        +String rejectionReason
        +DateTime createdAt
        +DateTime updatedAt
    }

    User "1" <--> "0..1" ArtisanProfile : owns
    User "1" --> "*" Booking : places as client
    User "1" --> "*" Review : writes
    User "1" --> "*" Message : sends/receives
    User "1" --> "*" Notification : receives

    Category "1" --> "*" ArtisanProfile : classifies
    Category "1" --> "*" Booking : categorizes

    ArtisanProfile "1" --> "*" PortfolioImage : showcases
    ArtisanProfile "1" --> "*" Certificate : submits
    ArtisanProfile "1" --> "*" AvailabilitySlot : configures
    ArtisanProfile "1" --> "*" DateExclusion : excludes
    ArtisanProfile "1" --> "*" Booking : receives
    ArtisanProfile "1" --> "*" Review : evaluated in

    Booking "1" <--> "0..1" Payment : settled by
    Booking "1" <--> "0..1" Review : reviewed by
    Booking "1" --> "*" Message : threads
```

---

## 3. Sequence Diagrams

### 3.1 Sequence Diagram: Booking Creation & Transactional Overlap Check
This diagram details the transactional concurrency guard enforcing double-booking prevention in accordance with `newStart < existingEnd AND newEnd > existingStart`.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client (Umukiriya)
    participant Web as React Frontend (Vite)
    participant Ctrl as BookingController
    participant Tx as Prisma Database Transaction
    participant DB as SQLite Database
    participant Artisan as Artisan User

    Client->>Web: Select Artisan, Date (2026-11-10), 09:00-11:00 & Submit
    Web->>Ctrl: POST /api/bookings (JWT, payload)
    Ctrl->>Tx: prisma.$transaction(async tx)
    activate Tx

    Tx->>DB: Query ArtisanProfile by ID (must be APPROVED and active)
    DB-->>Tx: Artisan record confirmed

    Tx->>DB: Query DateExclusion for 2026-11-10
    DB-->>Tx: No date exclusion found

    Tx->>DB: Query AvailabilitySlot for Day of Week (Tuesday)
    DB-->>Tx: Slot 08:00 - 17:00 covers requested 09:00 - 11:00

    Tx->>DB: SELECT Bookings WHERE artisanProfileId = X AND scheduledDate = Date<br/>AND status IN ('PENDING', 'ACCEPTED', 'IN_PROGRESS')<br/>AND (startTime < '11:00' AND endTime > '09:00')
    alt Conflicting Booking Found
        DB-->>Tx: 1 Overlapping row exists
        Tx-->>Ctrl: Abort transaction (409 Conflict)
        Ctrl-->>Web: 409 Conflict ("Time slot is already booked")
        Web-->>Client: Display conflict banner with alternative slot suggestions
    else Time Window Free
        DB-->>Tx: 0 overlapping records
        Tx->>DB: INSERT INTO Booking (bookingNumber, status='PENDING', price in RWF)
        Tx->>DB: INSERT INTO Notification (recipient: Artisan, type='BOOKING_UPDATE')
        DB-->>Tx: Booking record persisted
        deactivate Tx
        Ctrl-->>Web: 201 Created (Booking details)
        Web-->>Client: Navigate to Booking Confirmation & Status View
        Ctrl-)Artisan: Push Notification ("New Booking Request from Client")
    end
```

---

### 3.2 Sequence Diagram: Mobile Money Payment Simulation (MTN MoMo / Airtel Money)
This diagram illustrates the simulated telecommunications gateway interaction and the non-cascading (`onDelete: Restrict`) payment settlement flow.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client (Umukiriya)
    participant Web as React Frontend (Vite)
    participant Ctrl as PaymentController
    participant Gateway as MoMo Simulator (Rwanda Telco)
    participant Tx as Prisma Transaction
    participant DB as SQLite Database
    actor Artisan as Artisan (Umukozi)

    Client->>Web: Select Booking, Choose MTN MoMo, Enter Phone (+250788300101)
    Web->>Ctrl: POST /api/bookings/:id/payment (method: MTN_MOMO)
    Ctrl->>DB: Verify Booking belongs to Client and status in ('ACCEPTED', 'IN_PROGRESS', 'COMPLETED')
    Ctrl->>Gateway: Initiate USSD Push simulation (Amount RWF, Phone)
    Gateway-->>Ctrl: Approval simulated: STATUS_SUCCESS (TxnRef: MOMO-RW-2026-XXXX)

    Ctrl->>Tx: prisma.$transaction(async tx)
    activate Tx
    Tx->>DB: INSERT INTO Payment (bookingId, amount, method, transactionRef, status='PAID')
    Tx->>DB: UPDATE Booking SET paymentStatus='PAID'
    Tx->>DB: INSERT INTO Notification (recipient: Artisan, message="Payment of X RWF confirmed")
    deactivate Tx

    Ctrl-->>Web: 200 OK (Payment confirmation & receipt)
    Web-->>Client: Display Green Payment Receipt Modal
    Ctrl-)Artisan: Real-time notification of funds receipt
```

---

### 3.3 Sequence Diagram: Verified Rating & Review Submission
This diagram demonstrates the 1-to-1 completed booking constraint and dynamic artisan aggregate rating recalculation.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client (Umukiriya)
    participant Web as React Frontend (Vite)
    participant Ctrl as ReviewController
    participant Tx as Prisma Transaction
    participant DB as SQLite Database

    Client->>Web: Select Completed Booking, Score 5 Stars, Write Feedback
    Web->>Ctrl: POST /api/artisans/:id/reviews (bookingId, rating=5, comment)
    Ctrl->>DB: Query Booking (verify clientId, artisanProfileId, status=='COMPLETED')
    Ctrl->>DB: Query existing Review for bookingId (1:1 constraint)

    alt Booking Not Completed OR Already Reviewed
        DB-->>Ctrl: Validation failed
        Ctrl-->>Web: 400 Bad Request ("Only completed, unreviewed bookings are eligible")
        Web-->>Client: Show validation error
    else Eligible for Review
        Ctrl->>Tx: prisma.$transaction(async tx)
        activate Tx
        Tx->>DB: INSERT INTO Review (bookingId, rating=5, comment, clientId, artisanProfileId)
        Tx->>DB: SELECT AVG(rating) as avgRating, COUNT(id) as count FROM Review WHERE artisanProfileId = X
        DB-->>Tx: avgRating = 4.9, count = 13
        Tx->>DB: UPDATE ArtisanProfile SET averageRating=4.9, totalReviews=13
        Tx->>DB: INSERT INTO Notification (recipient: Artisan, title="New 5-star review")
        deactivate Tx
        Ctrl-->>Web: 201 Created (Review & updated profile rating)
        Web-->>Client: Update UI with review confirmation and refreshed rating badge
    end
```

### 3.4 Sequence Diagram: Admin Artisan Credential Audit & Verification
This diagram documents the administrative review flow for pending artisan profiles, unmasked 16-digit Rwandan National ID inspection, and database state transitions.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as System Administrator
    participant Web as React Admin Console
    participant Ctrl as AdminController
    participant Tx as Prisma Database Transaction
    participant DB as SQLite Database
    participant Artisan as Artisan User

    Admin->>Web: Navigate to Artisan Verification Queue
    Web->>Ctrl: GET /api/admin/artisans?status=PENDING (Bearer JWT)
    Ctrl->>Ctrl: Verify Admin RBAC (req.user.role === 'ADMIN')
    Ctrl->>DB: Query ArtisanProfiles with PENDING status
    DB-->>Ctrl: Returns profiles with UNMASKED 16-digit National ID & Certificates
    Ctrl-->>Web: 200 OK (Pending artisans queue)
    Web-->>Admin: Render artisan card (Eric Nshimyumuremyi, NID: 1199280067890123)

    Admin->>Web: Review TVET Certificate & Click "Approve Artisan"
    Web->>Ctrl: PATCH /api/admin/artisans/:id/verify ({ status: "APPROVED", notes: "Vetted" })
    Ctrl->>Tx: prisma.$transaction(async tx)
    activate Tx

    Tx->>DB: UPDATE ArtisanProfile SET verificationStatus="APPROVED", verificationNotes="Vetted"
    DB-->>Tx: Profile updated
    Tx->>DB: INSERT INTO Notification (userId=artisan.userId, type="ACCOUNT_VERIFICATION", title="Profile Approved!")
    DB-->>Tx: Notification persisted
    deactivate Tx

    Ctrl-->>Web: 200 OK (Artisan approved successfully)
    Web-->>Admin: Show confirmation banner & update UI status badge to APPROVED
    Ctrl-)Artisan: In-App notification arrives ("Your profile is now live on Umurava")

    Note over Artisan,DB: Artisan is now immediately discoverable via public GET /api/artisans
```

---

## 4. Activity Diagram: Booking Lifecycle Flow

The activity diagram documents the workflow from initial search through conflict verification, artisan response, work execution, payment settlement, and review posting.

```mermaid
flowchart TD
    Start([Client searches for an artisan]) --> Filter[Filter by Category, District, Price, Rating]
    Filter --> ViewProfile[Inspect Artisan Profile, TVET Badges & Portfolio]
    ViewProfile --> CheckCalendar[Query Artisan Availability Calendar]
    CheckCalendar --> PickTime[Select Date and Start/End Time Window]
    PickTime --> FillDetails[Enter Service Description and Kigali Address]
    FillDetails --> SubmitRequest[Submit Booking Request to API]

    SubmitRequest --> ConflictCheck{Database Transaction: Overlap Check}
    ConflictCheck -- "Overlap Detected (409)" --> ConflictNotice[Show Conflict Warning & Suggest Alternate Slots]
    ConflictNotice --> PickTime

    ConflictCheck -- "No Overlap" --> SavePending[Save Booking as PENDING]
    SavePending --> NotifyArtisan[Send Notification to Artisan]

    NotifyArtisan --> Decision{Artisan Decision}
    Decision -- "Decline" --> RecordDecline[Set Status: DECLINED with Reason]
    RecordDecline --> NotifyClientDeclined[Notify Client] --> TerminateDeclined([Booking Closed])

    Decision -- "Accept" --> RecordAccepted[Set Status: ACCEPTED]
    RecordAccepted --> NotifyClientAccepted[Notify Client & Reveal Artisan Phone]
    NotifyClientAccepted --> DayOfWork[Scheduled Work Day Arrives]

    DayOfWork --> StartWork[Artisan Sets Status: IN_PROGRESS]
    StartWork --> PerformService[Artisan Executes Skilled Service on Site]
    PerformService --> FinishWork[Artisan Sets Status: COMPLETED]

    FinishWork --> MakePayment[Client Selects MTN MoMo / Airtel / Cash]
    MakePayment --> RecordPayment[Persist Payment Record (onDelete: Restrict)]
    RecordPayment --> PromptReview[Client Prompts for Verified Review]
    PromptReview --> SubmitReview[Client Submits 1-5 Star Rating & Comment]
    SubmitReview --> UpdateMetrics[System Updates Artisan Average Rating & Review Count]
    UpdateMetrics --> CompleteLifecycle([Booking Lifecycle Completed Successfully])
```

---

## 5. State Machine Diagram: Booking Status Transitions

This state machine diagram details the state transitions of a `Booking` instance, ensuring that only valid, authorized transitions occur.

```mermaid
stateDiagram-v2
    [*] --> PENDING : Client Submits Request

    PENDING --> ACCEPTED : Artisan Accepts Job
    PENDING --> DECLINED : Artisan Declines (reason required)
    PENDING --> CANCELLED : Client Cancels Request

    ACCEPTED --> IN_PROGRESS : Artisan Starts Work
    ACCEPTED --> CANCELLED : Client or Artisan Cancels

    IN_PROGRESS --> COMPLETED : Artisan Finishes Work
    IN_PROGRESS --> CANCELLED : Exceptional Cancellation

    DECLINED --> [*] : Terminal State
    CANCELLED --> [*] : Terminal State
    COMPLETED --> [*] : Eligible for Payment & Review
```

---

## 6. Sequence Diagrams: Phase 5 Key Workflows

### 6.1 Simulated Payment Settlement Sequence (MoMo / Airtel / Cash)

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Frontend as React Client
    participant API as Express API
    participant DB as SQLite / Prisma
    actor Artisan

    Note over Client, Artisan: Booking status is COMPLETED
    Client->>Frontend: Clicks "Pay Now"
    Frontend->>Frontend: Selects method (MTN MoMo / Airtel / Cash) & enters Rwandan phone
    Frontend->>API: POST /api/bookings/:id/payments/initiate (method, phone, simulateFailure)
    
    API->>DB: Query booking (status, agreedPrice, existing payment)
    alt Booking status != COMPLETED or already PAID
        API-->>Frontend: 400 Bad Request (Invalid state or double payment)
    else Invalid Rwandan Carrier Prefix
        API-->>Frontend: 400 Bad Request (078/079 for MTN, 072/073 for Airtel)
    else Simulate Failure Triggered
        API->>DB: Upsert Payment (status: FAILED, failureReason)
        API-->>Frontend: 400 Simulated Provider Failure
    else Method is MTN_MOMO or AIRTEL_MONEY
        API->>DB: Upsert Payment (status: PAID, amount = agreedPrice, transactionRef)
        API->>DB: Create Notification for Artisan (Payment Received)
        API-->>Frontend: 200 OK (Payment Confirmed, isSimulated: true)
        Frontend-->>Client: Displays Printable Receipt with MOMO-RW- Ref
    else Method is CASH
        API->>DB: Upsert Payment (status: PENDING, transactionRef: CASH-PENDING-)
        API->>DB: Create Notification for Artisan (Cash Handover Pending)
        API-->>Frontend: 200 OK (Cash Settlement Pending)
        Artisan->>API: POST /api/bookings/:id/payments/confirm-cash
        API->>DB: Update Payment (status: PAID, transactionRef: CASH-RW-)
        API->>DB: Create Notification for Client (Cash Confirmed)
        API-->>Artisan: 200 OK (Cash Received Confirmed)
    end
```

### 6.2 In-App Booking Chat Polling & Messaging Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Frontend as React Client
    participant API as Express API
    participant DB as SQLite / Prisma
    actor Artisan

    Note over Client, Artisan: Booking status is ACCEPTED, IN_PROGRESS, or COMPLETED
    Client->>Frontend: Opens Booking Chat Modal
    Frontend->>API: GET /api/bookings/:id/messages
    API->>DB: Query messages (oldest first) & verify participant
    API-->>Frontend: 200 OK (messages array, isReadOnly flag)

    loop Polling Every 5 Seconds
        Frontend->>API: GET /api/bookings/:id/messages
        API-->>Frontend: Updated messages
    end

    Client->>Frontend: Types message & clicks Send
    Frontend->>API: POST /api/bookings/:id/messages (content)
    Note over API: Rate limit check (< 500ms) & XSS sanitization
    API->>DB: Save sanitized Message
    API->>DB: Check if unread notification exists for recipient
    alt No unread notification exists
        API->>DB: Create single Notification (type: NEW_MESSAGE)
    end
    API-->>Frontend: 201 Created (sanitized message)

    Artisan->>API: PATCH /api/bookings/:id/messages/read
    API->>DB: Mark received messages isRead: true & mark notification read
    API-->>Artisan: 200 OK (markedCount)
```

### 6.3 Verified Review, Artisan Reply & Moderation Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as Express API
    participant DB as SQLite / Prisma
    actor Artisan
    actor Admin

    Note over Client, Artisan: Booking status is COMPLETED
    Client->>API: POST /api/bookings/:id/reviews (rating 1-5, comment)
    API->>DB: Verify client ownership & booking COMPLETED & no duplicate review
    API->>DB: Atomic Transaction: Create Review + Recalculate averageRating & totalReviews
    API->>DB: Create Notification for Artisan (type: REVIEW_SUBMITTED)
    API-->>Client: 201 Created (Review persisted, stats updated)

    Artisan->>API: POST /api/reviews/:id/reply (reply text)
    API->>DB: Verify artisan ownership & no prior reply
    API->>DB: Save artisanReply & artisanRepliedAt
    API-->>Artisan: 200 OK (Reply published)

    opt Admin Moderation of Abusive Review
        Admin->>API: PATCH /api/reviews/:id/hide (isHidden: true, reason)
        API->>DB: Atomic Transaction: Update isHidden + Recalculate averageRating excluding hidden
        API-->>Admin: 200 OK (Review hidden, stats recomputed)
    end
```

