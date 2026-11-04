-- CreateTable
CREATE TABLE "DateExclusion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "artisanProfileId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "reason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DateExclusion_artisanProfileId_fkey" FOREIGN KEY ("artisanProfileId") REFERENCES "ArtisanProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingNumber" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "artisanProfileId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "serviceDescription" TEXT NOT NULL,
    "jobAddress" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "sector" TEXT,
    "scheduledDate" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "estimatedDurationHours" REAL,
    "agreedPrice" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "cancellationReason" TEXT,
    "declinedReason" TEXT,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_artisanProfileId_fkey" FOREIGN KEY ("artisanProfileId") REFERENCES "ArtisanProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("agreedPrice", "artisanProfileId", "bookingNumber", "cancellationReason", "categoryId", "clientId", "createdAt", "declinedReason", "deletedAt", "district", "endTime", "estimatedDurationHours", "id", "jobAddress", "scheduledDate", "sector", "serviceDescription", "startTime", "status", "updatedAt") SELECT "agreedPrice", "artisanProfileId", "bookingNumber", "cancellationReason", "categoryId", "clientId", "createdAt", "declinedReason", "deletedAt", "district", "endTime", "estimatedDurationHours", "id", "jobAddress", "scheduledDate", "sector", "serviceDescription", "startTime", "status", "updatedAt" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_bookingNumber_key" ON "Booking"("bookingNumber");
CREATE INDEX "Booking_artisanProfileId_scheduledDate_status_idx" ON "Booking"("artisanProfileId", "scheduledDate", "status");
CREATE INDEX "Booking_clientId_idx" ON "Booking"("clientId");
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
CREATE INDEX "Booking_scheduledDate_idx" ON "Booking"("scheduledDate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "DateExclusion_artisanProfileId_idx" ON "DateExclusion"("artisanProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "DateExclusion_artisanProfileId_date_key" ON "DateExclusion"("artisanProfileId", "date");
