import '../helpers/enforceTestEnv.js';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  prisma,
  startEphemeralServer,
  apiRequest,
  uniqueSuffix,
  uniqueRwandaPhone,
  futureDateString,
  createCleanupTracker,
  loginAccount,
} from '../helpers/apiTestHarness.js';
import { errorHandler } from '../../src/middleware/error.middleware.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Phase 2B Integration Tests: IT-001, IT-002 & IT-003 (Middleware, Prisma ORM, Transactions & Defect Probes)', () => {
  let srv;
  let tracker;
  let adminToken;
  let categoryId;

  let client1Token;
  let client1Email;
  let client1Id;
  let client2Token;
  let artisanToken;
  let artisanProfileId;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.token;

    const cat = await prisma.category.findFirst({ where: { isActive: true } });
    categoryId = cat.id;

    // Synthetic Client 1
    client1Email = `${uniqueSuffix('it_cli1')}@test.umurava.rw`;
    const r1 = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: client1Email,
        password: 'Password123!',
        fullName: 'Integration Client One',
        phone: uniqueRwandaPhone('078'),
        role: 'CLIENT',
      },
    });
    assert.equal(r1.status, 201);
    client1Token = r1.data.data.token;
    client1Id = r1.data.data.user.id;
    tracker.trackUser(client1Id);

    // Synthetic Client 2 (for concurrent booking race & cross-user notification guard)
    const r2 = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('it_cli2')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Integration Client Two',
        phone: uniqueRwandaPhone('072'),
        role: 'CLIENT',
      },
    });
    assert.equal(r2.status, 201);
    client2Token = r2.data.data.token;
    tracker.trackUser(r2.data.data.user.id);

    // Synthetic Approved Artisan with 7-day availability
    const rArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('it_art')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Integration Artisan',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId,
        district: 'Gasabo',
        sector: 'Kimironko',
        priceType: 'HOURLY',
        startingPrice: 12000,
      },
    });
    assert.equal(rArt.status, 201);
    artisanToken = rArt.data.data.token;
    artisanProfileId = rArt.data.data.user.artisanProfile.id;
    tracker.trackUser(rArt.data.data.user.id);
    tracker.trackArtisanProfile(artisanProfileId);

    await apiRequest(srv.baseUrl, `/api/admin/artisans/${artisanProfileId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'APPROVED' },
    });

    await apiRequest(srv.baseUrl, '/api/artisans/me/availability/slots', {
      method: 'PUT',
      token: artisanToken,
      body: {
        slots: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          dayOfWeek,
          startTime: '08:00',
          endTime: '18:00',
          isAvailable: true,
        })),
      },
    });
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('IT-001: Auth Middleware -> Controller -> Prisma User State Integration (FR-AUTH-006, 008, FR-USER-002, 003)', () => {
    it('persists PATCH /api/auth/me and POST /api/auth/change-password across SQLite and invalidates old password', async () => {
      const patchMe = await apiRequest(srv.baseUrl, '/api/auth/me', {
        method: 'PATCH',
        token: client1Token,
        body: { fullName: 'Integration Client Updated' },
      });
      assert.equal(patchMe.status, 200);
      assert.equal(patchMe.data.data.user.fullName, 'Integration Client Updated');

      // Wrong current password rejected (400)
      const badChange = await apiRequest(srv.baseUrl, '/api/auth/change-password', {
        method: 'POST',
        token: client1Token,
        body: { currentPassword: 'WrongPassword1!', newPassword: 'NewPassword9!' },
      });
      assert.equal(badChange.status, 400);

      // Valid password rotation
      const okChange = await apiRequest(srv.baseUrl, '/api/auth/change-password', {
        method: 'POST',
        token: client1Token,
        body: { currentPassword: 'Password123!', newPassword: 'NewPassword9!' },
      });
      assert.equal(okChange.status, 200);

      // Old password fails; new password succeeds
      assert.equal((await loginAccount(srv.baseUrl, client1Email, 'Password123!')).status, 401);
      const newLogin = await loginAccount(srv.baseUrl, client1Email, 'NewPassword9!');
      assert.equal(newLogin.status, 200);
      client1Token = newLogin.data.data.token;
    });

    it('immediately revokes an active unexpired JWT (403) when Admin deactivates the user in SQLite', async () => {
      // Create dedicated user so client1 remains active for IT-002/IT-003
      const rTemp = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('it001_rev')}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Mid-Session Revoke User',
          phone: uniqueRwandaPhone('073'),
          role: 'CLIENT',
        },
      });
      assert.equal(rTemp.status, 201);
      const liveToken = rTemp.data.data.token;
      const tempId = rTemp.data.data.user.id;
      tracker.trackUser(tempId);

      // Works before suspension
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/me', { token: liveToken })).status, 200);

      // Admin deactivates in DB while token is still unexpired
      const deact = await apiRequest(srv.baseUrl, `/api/admin/users/${tempId}/status`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false },
      });
      assert.equal(deact.status, 200);

      // authenticate middleware re-reads SQLite User.isActive -> immediate 403
      const afterRevoke = await apiRequest(srv.baseUrl, '/api/auth/me', { token: liveToken });
      assert.equal(afterRevoke.status, 403);
    });
  });

  describe('IT-002: Concurrent Booking Transaction, Notifications & Prisma Error Mapping (P2002, P2025, P2003)', () => {
    it('prevents concurrent double-booking via Prisma transaction and creates artisan notifications', async () => {
      const raceDate = futureDateString(30);
      const payload = {
        artisanProfileId,
        scheduledDate: raceDate,
        startTime: '10:00',
        endTime: '12:00',
        jobDescription: 'Concurrent overlap race test',
        address: 'KG 15 Ave',
        district: 'Gasabo',
      };

      const [resA, resB] = await Promise.all([
        apiRequest(srv.baseUrl, '/api/bookings', { method: 'POST', token: client1Token, body: payload }),
        apiRequest(srv.baseUrl, '/api/bookings', { method: 'POST', token: client2Token, body: payload }),
      ]);

      const statuses = [resA.status, resB.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [201, 409], `Expected [201, 409] for concurrent race, got ${JSON.stringify(statuses)}`);

      const winner = resA.status === 201 ? resA.data.data : resB.data.data;
      tracker.trackBooking(winner.id);

      // Verify artisan received notification and mark-read / cross-user 403 / read-all work end-to-end
      const notifs = await apiRequest(srv.baseUrl, '/api/notifications', { token: artisanToken });
      assert.equal(notifs.status, 200);
      assert.ok(notifs.data.data.unreadCount >= 1);
      const firstNotifId = notifs.data.data.notifications[0].id;

      // Cross-user mark-read blocked (IDOR-safe 404 Notification not found)
      const crossRead = await apiRequest(srv.baseUrl, `/api/notifications/${firstNotifId}/read`, {
        method: 'PATCH',
        token: client2Token,
      });
      assert.equal(crossRead.status, 404);

      // Owner marks single + bulk read
      assert.equal(
        (await apiRequest(srv.baseUrl, `/api/notifications/${firstNotifId}/read`, {
          method: 'PATCH',
          token: artisanToken,
        })).status,
        200
      );
      assert.equal(
        (await apiRequest(srv.baseUrl, '/api/notifications/read-all', {
          method: 'PATCH',
          token: artisanToken,
        })).status,
        200
      );
      const afterReadAll = await apiRequest(srv.baseUrl, '/api/notifications', { token: artisanToken });
      assert.equal(afterReadAll.data.data.unreadCount, 0);
    });

    it('maps real Prisma P2002 (unique -> 409), P2025 (not found -> 404), and P2003 (FK -> 400) via errorHandler', async () => {
      // 1. Real P2002 (duplicate User.email in seng8325_test.db)
      let p2002Err = null;
      try {
        await prisma.user.create({
          data: {
            email: client1Email,
            passwordHash: 'irrelevant',
            fullName: 'Duplicate Trigger',
            phone: uniqueRwandaPhone('078'),
            role: 'CLIENT',
          },
        });
      } catch (err) {
        p2002Err = err;
      }
      assert.equal(p2002Err?.code, 'P2002');
      const res2002 = createMockRes();
      errorHandler(p2002Err, { method: 'POST', url: '/api/auth/register' }, res2002, () => {});
      assert.equal(res2002.statusCode, 409);
      assert.equal(res2002.body.success, false);

      // 2. Real P2025 (updating nonexistent Category in seng8325_test.db)
      let p2025Err = null;
      try {
        await prisma.category.update({
          where: { id: '00000000-0000-4000-8000-000000000000' },
          data: { description: 'Nonexistent' },
        });
      } catch (err) {
        p2025Err = err;
      }
      assert.equal(p2025Err?.code, 'P2025');
      const res2025 = createMockRes();
      errorHandler(p2025Err, { method: 'PATCH', url: '/api/categories/none' }, res2025, () => {});
      assert.equal(res2025.statusCode, 404);
      assert.equal(res2025.body.success, false);

      // 3. Real P2003 (foreign key violation on ArtisanProfile.categoryId in seng8325_test.db)
      let p2003Err = null;
      try {
        await prisma.artisanProfile.create({
          data: {
            userId: client1Id,
            categoryId: '00000000-0000-4000-8000-000000000000',
            district: 'Gasabo',
            sector: 'Remera',
            startingPrice: 5000,
          },
        });
      } catch (err) {
        p2003Err = err;
      }
      assert.equal(p2003Err?.code, 'P2003');
      const res2003 = createMockRes();
      errorHandler(p2003Err, { method: 'POST', url: '/api/artisans' }, res2003, () => {});
      assert.equal(res2003.statusCode, 400);
      assert.equal(res2003.body.success, false);
    });
  });

  describe('IT-003: Payment Ledger Integrity (onDelete: Restrict) & Suspected Defect Runtime Probes', () => {
    it('IT-003a: persists completed payment ledger and enforces SQLite FK onDelete: Restrict on Booking (FR-PAY-005)', async () => {
      const payDate = futureDateString(31);
      const bk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: client1Token,
        body: {
          artisanProfileId,
          scheduledDate: payDate,
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'Ledger FK Restrict test',
          address: 'KG 20 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(bk.status, 201);
      const bkId = bk.data.data.id;
      tracker.trackBooking(bkId);

      for (const status of ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED']) {
        await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/status`, {
          method: 'PATCH',
          token: artisanToken,
          body: { status },
        });
      }

      const pay = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/payments/initiate`, {
        method: 'POST',
        token: client1Token,
        body: { method: 'AIRTEL_MONEY', phoneNumber: '0722123456' },
      });
      assert.equal(pay.status, 200);
      assert.equal(pay.data.data.payment.status, 'PAID');

      // Direct Prisma hard-delete on Booking must fail with P2003 due to Payment.booking onDelete: Restrict
      let fkErr = null;
      try {
        await prisma.booking.delete({ where: { id: bkId } });
      } catch (err) {
        fkErr = err;
      }
      assert.equal(fkErr?.code, 'P2003', 'Expected Prisma P2003 (onDelete: Restrict) when deleting paid booking');
    });

    it('IT-003b (SRS FR-BOOK-007 Probe -> DEF-002): masks counterpart phone on GET /api/bookings/:id/payment for PENDING booking', async () => {
      const pendingDate = futureDateString(32);
      const bk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: client1Token,
        body: {
          artisanProfileId,
          scheduledDate: pendingDate,
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'Pending phone masking check on payment endpoint',
          address: 'KG 21 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(bk.status, 201);
      const bkId = bk.data.data.id;
      tracker.trackBooking(bkId);

      const payDetail = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/payment`, {
        token: client1Token,
      });
      assert.equal(payDetail.status, 200);
      assert.equal(
        payDetail.data.data.artisan.phone,
        null,
        `DEF-002 CONFIRMED: GET /api/bookings/${bkId}/payment exposed unmasked artisan phone "${payDetail.data.data.artisan.phone}" on PENDING booking (violates FR-BOOK-007)`
      );
    });

    it('IT-003c (SRS FR-CAT-001 Probe -> DEF-003): returns inactive categories to ADMIN on GET /api/categories?includeInactive=true', async () => {
      const created = await apiRequest(srv.baseUrl, '/api/categories', {
        method: 'POST',
        token: adminToken,
        body: { name: `Inactive Probe ${Date.now()}`, slug: `inactive-probe-${Date.now()}` },
      });
      assert.equal(created.status, 201);
      const catId = created.data.data.id;
      tracker.trackCategory(catId);

      // Deactivate it via PATCH
      const deact = await apiRequest(srv.baseUrl, `/api/categories/${catId}`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false },
      });
      assert.equal(deact.status, 200);

      const listAll = await apiRequest(srv.baseUrl, '/api/categories?includeInactive=true', {
        token: adminToken,
      });
      assert.equal(listAll.status, 200);
      const found = listAll.data.data.some((c) => c.id === catId);
      assert.equal(
        found,
        true,
        'DEF-003 CONFIRMED: GET /api/categories?includeInactive=true omitted deactivated category for authenticated ADMIN (missing optional authenticate middleware in category.routes.js:17)'
      );
    });

    it('IT-003d (SRS FR-BOOK-008 Probe -> DEF-006): returns 404 on secondary booking routes after soft-delete', async () => {
      const delDate = futureDateString(33);
      const bk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: client1Token,
        body: {
          artisanProfileId,
          scheduledDate: delDate,
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'Soft delete consistency probe',
          address: 'KG 22 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(bk.status, 201);
      const bkId = bk.data.data.id;
      tracker.trackBooking(bkId);

      // Soft-delete booking
      const del = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}`, {
        method: 'DELETE',
        token: client1Token,
      });
      assert.equal(del.status, 200);

      // Primary route returns 404
      assert.equal((await apiRequest(srv.baseUrl, `/api/bookings/${bkId}`, { token: client1Token })).status, 404);

      // Secondary route GET /api/bookings/:id/payment should ALSO return 404
      const secondary = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/payment`, {
        token: client1Token,
      });
      assert.equal(
        secondary.status,
        404,
        `DEF-006 CONFIRMED: GET /api/bookings/${bkId}/payment returned HTTP ${secondary.status} for a soft-deleted booking (payment.controller.js does not check deletedAt)`
      );
    });
  });
});
