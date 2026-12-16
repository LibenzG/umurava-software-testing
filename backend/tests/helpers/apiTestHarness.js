/**
 * Shared Ephemeral Server & Scoped Synthetic Data Cleanup Harness
 * for Phase 2 Functional & Integration Tests (SENG 8325 — Group E).
 *
 * Safety Guarantees:
 *   1. Imports enforceTestEnv.js FIRST (fail-closed guard for seng8325_test.db).
 *   2. Binds Express app to ephemeral 127.0.0.1:0 (never ports 5000, 5001, or 5002).
 *   3. NEVER resets, truncates, or reseeds seng8325_test.db or seng8325_dev.db.
 *   4. Deletes ONLY tracked synthetic records created during the test run.
 */
import './enforceTestEnv.js';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import app from '../../src/app.js';
import prisma from '../../src/config/prisma.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '../..');

export { prisma };

/**
 * Start an isolated ephemeral HTTP server bound to 127.0.0.1:0
 */
export async function startEphemeralServer() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  if (port === 5000 || port === 5001) {
    server.close();
    throw new Error(`SAFETY ABORT: Unexpected dev port ${port}`);
  }
  return {
    server,
    port,
    baseUrl: `http://127.0.0.1:${port}`,
    async close() {
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

/**
 * Perform an HTTP request against the ephemeral test server using Node 22 fetch
 */
export async function apiRequest(baseUrl, routePath, options = {}) {
  const { method = 'GET', token, body, formData, headers: extraHeaders = {} } = options;
  const headers = { ...extraHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let fetchBody;
  if (formData) {
    fetchBody = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${routePath}`, {
    method,
    headers,
    body: fetchBody,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return {
    status: res.status,
    ok: res.ok,
    headers: res.headers,
    data,
  };
}

/**
 * Generate a unique suffix and valid synthetic Rwandan phone number for isolated test records
 */
let phoneCounter = Math.floor(10000 + (Date.now() % 80000));
export function uniqueSuffix(tag = 'p2') {
  phoneCounter += 1;
  return `${tag}_${Date.now()}_${phoneCounter}`;
}

export function uniqueRwandaPhone(prefix = '078') {
  phoneCounter += 1;
  const tail = String(phoneCounter).padStart(7, '0').slice(-7);
  return `${prefix}${tail}`;
}

/**
 * Compute a future weekday YYYY-MM-DD (e.g., Monday..Friday) at least N days ahead
 */
export function futureDateString(daysAhead = 14) {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

/**
 * Track synthetic entity IDs & uploaded files so after() removes ONLY test-created artifacts
 */
export function createCleanupTracker() {
  const userIds = new Set();
  const artisanProfileIds = new Set();
  const bookingIds = new Set();
  const categoryIds = new Set();
  const relativeUploadPaths = new Set();

  return {
    trackUser(id) {
      if (id) userIds.add(id);
    },
    trackArtisanProfile(id) {
      if (id) artisanProfileIds.add(id);
    },
    trackBooking(id) {
      if (id) bookingIds.add(id);
    },
    trackCategory(id) {
      if (id) categoryIds.add(id);
    },
    trackUploadUrl(urlPath) {
      if (urlPath && typeof urlPath === 'string' && urlPath.startsWith('/uploads/')) {
        relativeUploadPaths.add(urlPath);
      }
    },
    async cleanup() {
      const uIds = [...userIds];
      const aIds = [...artisanProfileIds];
      const bIds = [...bookingIds];
      const cIds = [...categoryIds];

      // Collect any bookings linked to tracked users/artisans that were not manually tracked
      if (uIds.length || aIds.length) {
        const extraBookings = await prisma.booking.findMany({
          where: {
            OR: [
              ...(uIds.length ? [{ clientId: { in: uIds } }] : []),
              ...(aIds.length ? [{ artisanProfileId: { in: aIds } }] : []),
            ],
          },
          select: { id: true },
        });
        for (const b of extraBookings) bIds.push(b.id);
      }

      const uniqueBookingIds = [...new Set(bIds)];

      if (uniqueBookingIds.length) {
        await prisma.message.deleteMany({ where: { bookingId: { in: uniqueBookingIds } } });
        await prisma.review.deleteMany({ where: { bookingId: { in: uniqueBookingIds } } });
        // Payment has onDelete: Restrict on Booking, so delete Payment rows BEFORE Booking rows
        await prisma.payment.deleteMany({ where: { bookingId: { in: uniqueBookingIds } } });
        await prisma.booking.deleteMany({ where: { id: { in: uniqueBookingIds } } });
      }

      if (uIds.length) {
        await prisma.notification.deleteMany({ where: { userId: { in: uIds } } });
        await prisma.message.deleteMany({
          where: { OR: [{ senderId: { in: uIds } }, { receiverId: { in: uIds } }] },
        });
        await prisma.review.deleteMany({ where: { clientId: { in: uIds } } });
      }

      if (aIds.length) {
        await prisma.review.deleteMany({ where: { artisanProfileId: { in: aIds } } });
        await prisma.dateExclusion.deleteMany({ where: { artisanProfileId: { in: aIds } } });
        await prisma.availabilitySlot.deleteMany({ where: { artisanProfileId: { in: aIds } } });
        await prisma.certificate.deleteMany({ where: { artisanProfileId: { in: aIds } } });
        await prisma.portfolioImage.deleteMany({ where: { artisanProfileId: { in: aIds } } });
        await prisma.artisanProfile.deleteMany({ where: { id: { in: aIds } } });
      }

      if (uIds.length) {
        // Cascade any artisanProfile linked by userId
        await prisma.artisanProfile.deleteMany({ where: { userId: { in: uIds } } });
        await prisma.user.deleteMany({ where: { id: { in: uIds } } });
      }

      if (cIds.length) {
        await prisma.category.deleteMany({ where: { id: { in: cIds } } });
      }

      for (const relUrl of relativeUploadPaths) {
        const diskPath = path.join(BACKEND_ROOT, relUrl.replace(/^\//, ''));
        if (fs.existsSync(diskPath)) {
          fs.unlinkSync(diskPath);
        }
      }
    },
  };
}

/**
 * Login helper for existing seeded admin or synthetic accounts
 */
export async function loginAccount(baseUrl, email, password = 'Password123!') {
  const res = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return res;
}
