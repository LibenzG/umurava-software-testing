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

describe('Phase 2A Functional Tests: FT-005 & FT-006 (Availability, Double-Booking & Booking Lifecycle)', () => {
  let srv;
  let tracker;
  let adminToken;
  let clientToken;
  let hourlyArtisanToken;
  let hourlyArtisanProfileId;
  let fixedArtisanProfileId;

  const bookDate = futureDateString(21);
  const excludedDate = futureDateString(28);

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    adminToken = adminLogin.data.data.token;

    const cat = await prisma.category.findFirst({ where: { isActive: true } });

    // Create synthetic CLIENT
    const regCli = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft005_cli')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Client FT005',
        phone: uniqueRwandaPhone('078'),
        role: 'CLIENT',
      },
    });
    assert.equal(regCli.status, 201);
    clientToken = regCli.data.data.token;
    tracker.trackUser(regCli.data.data.user.id);

    // Create synthetic HOURLY artisan (10,000 RWF/hr) and approve via Admin
    const regHourly = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft005_hr')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Hourly Artisan',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId: cat.id,
        district: 'Gasabo',
        sector: 'Kimironko',
        priceType: 'HOURLY',
        startingPrice: 10000,
      },
    });
    assert.equal(regHourly.status, 201);
    hourlyArtisanToken = regHourly.data.data.token;
    hourlyArtisanProfileId = regHourly.data.data.user.artisanProfile.id;
    tracker.trackUser(regHourly.data.data.user.id);
    tracker.trackArtisanProfile(hourlyArtisanProfileId);

    const approveHr = await apiRequest(srv.baseUrl, `/api/admin/artisans/${hourlyArtisanProfileId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'APPROVED' },
    });
    assert.equal(approveHr.status, 200);

    // Create synthetic FIXED artisan (25,000 RWF flat) and approve via Admin
    const regFixed = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft006_fx')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Fixed Artisan',
        phone: uniqueRwandaPhone('072'),
        role: 'ARTISAN',
        categoryId: cat.id,
        district: 'Nyarugenge',
        sector: 'Nyamirambo',
        priceType: 'FIXED',
        startingPrice: 25000,
      },
    });
    assert.equal(regFixed.status, 201);
    const fixedToken = regFixed.data.data.token;
    fixedArtisanProfileId = regFixed.data.data.user.artisanProfile.id;
    tracker.trackUser(regFixed.data.data.user.id);
    tracker.trackArtisanProfile(fixedArtisanProfileId);

    await apiRequest(srv.baseUrl, `/api/admin/artisans/${fixedArtisanProfileId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'APPROVED' },
    });

    // Give both artisans 08:00-17:00 recurring availability on all 7 days
    const allDays = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      dayOfWeek,
      startTime: '08:00',
      endTime: '17:00',
      isAvailable: true,
    }));
    const setHr = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/slots', {
      method: 'PUT',
      token: hourlyArtisanToken,
      body: { slots: allDays },
    });
    assert.equal(setHr.status, 200);

    const setFx = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/slots', {
      method: 'PUT',
      token: fixedToken,
      body: { slots: allDays },
    });
    assert.equal(setFx.status, 200);
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('FT-005: Availability Slots, Date Exclusions, & Double-Booking Prevention (FR-AVAIL-001..003, FR-BOOK-004)', () => {
    it('creates future date exclusion (201), rejects duplicate exclusion (409), and reports isDayOff publicly', async () => {
      // Valid future date exclusion
      const addExcl = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/exclusions', {
        method: 'POST',
        token: hourlyArtisanToken,
        body: { date: excludedDate, reason: 'Synthetic Training Day' },
      });
      assert.equal(addExcl.status, 201);

      // Duplicate date exclusion -> 409
      const dupExcl = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/exclusions', {
        method: 'POST',
        token: hourlyArtisanToken,
        body: { date: excludedDate, reason: 'Duplicate attempt' },
      });
      assert.equal(dupExcl.status, 409);

      // Public availability reports day off
      const pubAvail = await apiRequest(
        srv.baseUrl,
        `/api/artisans/${hourlyArtisanProfileId}/availability?date=${excludedDate}`
      );
      assert.equal(pubAvail.status, 200);
      assert.equal(pubAvail.data.data.isDayOff, true);
    });

    it('rejects past date exclusion on POST /api/artisans/me/availability/exclusions (FR-AVAIL-002 -> probes DEF-012)', async () => {
      const pastExcl = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/exclusions', {
        method: 'POST',
        token: hourlyArtisanToken,
        body: { date: '2020-01-15', reason: 'Past date probe' },
      });
      assert.equal(
        pastExcl.status,
        400,
        `DEF-012 CONFIRMED: POST /api/artisans/me/availability/exclusions accepted past date "2020-01-15" with HTTP ${pastExcl.status} instead of 400 (violates FR-AVAIL-002)`
      );
    });

    it('rejects overlapping weekly recurring slots on PUT /api/artisans/me/availability/slots (FR-AVAIL-001 -> probes DEF-010)', async () => {
      const cat = await prisma.category.findFirst({ where: { isActive: true } });
      const regTempArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('ft005_ov')}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Overlap Slot Probe Artisan',
          phone: uniqueRwandaPhone('073'),
          role: 'ARTISAN',
          categoryId: cat.id,
          district: 'Gasabo',
          sector: 'Remera',
          startingPrice: 10000,
        },
      });
      assert.equal(regTempArt.status, 201);
      tracker.trackUser(regTempArt.data.data.user.id);
      tracker.trackArtisanProfile(regTempArt.data.data.user.artisanProfile.id);

      const overlapSlots = await apiRequest(srv.baseUrl, '/api/artisans/me/availability/slots', {
        method: 'PUT',
        token: regTempArt.data.data.token,
        body: {
          slots: [
            { dayOfWeek: 1, startTime: '08:00', endTime: '12:00', isAvailable: true },
            { dayOfWeek: 1, startTime: '11:00', endTime: '15:00', isAvailable: true },
          ],
        },
      });
      assert.equal(
        overlapSlots.status,
        400,
        `DEF-010 CONFIRMED: PUT /api/artisans/me/availability/slots accepted overlapping Monday slots (08:00-12:00 & 11:00-15:00) with HTTP ${overlapSlots.status} instead of 400 (violates FR-AVAIL-001)`
      );
    });

    it('rejects booking on excluded date (400), past date (400), and outside working hours (400)', async () => {
      const onExcluded = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: excludedDate,
          startTime: '09:00',
          endTime: '11:00',
          jobDescription: 'Booking on excluded date',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(onExcluded.status, 400);

      const onPast = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: '2020-05-10',
          startTime: '09:00',
          endTime: '11:00',
          jobDescription: 'Booking in the past',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(onPast.status, 400);

      const outsideHours = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '07:59',
          endTime: '09:00',
          jobDescription: 'Starts 1 min before working hours',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(outsideHours.status, 400);
    });

    it('blocks overlapping booking (409) and allows adjacent non-overlapping slot (201)', async () => {
      const base = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '09:00',
          endTime: '11:00',
          jobDescription: 'Base 2-hour electrical check',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(base.status, 201);
      assert.equal(base.data.data.agreedPrice, 20000); // 2 hrs x 10,000 RWF
      tracker.trackBooking(base.data.data.id);

      // Overlapping interior/straddle slot -> 409
      const overlap = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '10:00',
          endTime: '12:00',
          jobDescription: 'Overlapping booking attempt',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(overlap.status, 409);

      // Adjacent slot starting exactly at 11:00 -> 201
      const adjacent = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '11:00',
          endTime: '12:00',
          jobDescription: 'Adjacent valid booking',
          address: 'KG 12 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(adjacent.status, 201);
      tracker.trackBooking(adjacent.data.data.id);
    });
  });

  describe('FT-006: Pricing Models, Phone Masking, Lifecycle Transitions & Soft-Delete (FR-BOOK-001..008)', () => {
    it('computes FIXED flat rate regardless of duration and blocks ARTISAN/ADMIN from creating bookings (403)', async () => {
      const fixedBook = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: fixedArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '09:00',
          endTime: '12:00', // 3 hours, FIXED 25,000 RWF
          jobDescription: 'Fixed price 3-hour work',
          address: 'KN 4 St',
          district: 'Nyarugenge',
        },
      });
      assert.equal(fixedBook.status, 201);
      assert.equal(fixedBook.data.data.agreedPrice, 25000);
      tracker.trackBooking(fixedBook.data.data.id);

      const artAttempt = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: hourlyArtisanToken,
        body: {
          artisanProfileId: fixedArtisanProfileId,
          scheduledDate: bookDate,
          startTime: '13:00',
          endTime: '14:00',
          jobDescription: 'Artisan trying to book',
          address: 'KN 4 St',
          district: 'Nyarugenge',
        },
      });
      assert.equal(artAttempt.status, 403);
    });

    it('enforces phone masking on PENDING, unmasks on ACCEPTED, validates state transitions & terminal immutability', async () => {
      const lifecycleDate = futureDateString(22);
      const createRes = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: lifecycleDate,
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'Lifecycle state machine test',
          address: 'KG 5 Rd',
          district: 'Gasabo',
        },
      });
      assert.equal(createRes.status, 201);
      const bookingId = createRes.data.data.id;
      tracker.trackBooking(bookingId);

      // PENDING: counterpart phone masked on GET /api/bookings/:id
      const pendingDetail = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}`, {
        token: clientToken,
      });
      assert.equal(pendingDetail.status, 200);
      assert.equal(pendingDetail.data.data.artisanProfile.user.phone, null);

      // Client cannot accept their own booking (400)
      const clientAccept = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: clientToken,
        body: { status: 'ACCEPTED' },
      });
      assert.equal(clientAccept.status, 400);

      // Artisan accepts -> phone unmasked
      const acceptRes = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: hourlyArtisanToken,
        body: { status: 'ACCEPTED' },
      });
      assert.equal(acceptRes.status, 200);
      assert.equal(acceptRes.data.data.status, 'ACCEPTED');
      assert.ok(acceptRes.data.data.client.phone);

      // Illegal state skip: ACCEPTED -> COMPLETED directly (400)
      const skip = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: hourlyArtisanToken,
        body: { status: 'COMPLETED' },
      });
      assert.equal(skip.status, 400);

      // ACCEPTED -> IN_PROGRESS -> COMPLETED
      const inProg = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: hourlyArtisanToken,
        body: { status: 'IN_PROGRESS' },
      });
      assert.equal(inProg.status, 200);

      // Client cannot cancel IN_PROGRESS booking (400)
      const clientCancelInProg = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: clientToken,
        body: { status: 'CANCELLED', reason: 'Trying to cancel mid-job' },
      });
      assert.equal(clientCancelInProg.status, 400);

      const completed = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: hourlyArtisanToken,
        body: { status: 'COMPLETED' },
      });
      assert.equal(completed.status, 200);

      // Terminal immutability: COMPLETED -> CANCELLED rejected for client/artisan (400)
      const postCompleteCancel = await apiRequest(srv.baseUrl, `/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        token: clientToken,
        body: { status: 'CANCELLED', reason: 'Post completion' },
      });
      assert.equal(postCompleteCancel.status, 400);
    });

    it('allows client cancellation from PENDING and soft-deletion via DELETE /api/bookings/:id', async () => {
      const cancelDate = futureDateString(23);
      const createRes = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId: hourlyArtisanProfileId,
          scheduledDate: cancelDate,
          startTime: '14:00',
          endTime: '15:00',
          jobDescription: 'Booking to cancel and soft-delete',
          address: 'KG 8 St',
          district: 'Gasabo',
        },
      });
      assert.equal(createRes.status, 201);
      const id = createRes.data.data.id;
      tracker.trackBooking(id);

      const cancelRes = await apiRequest(srv.baseUrl, `/api/bookings/${id}/status`, {
        method: 'PATCH',
        token: clientToken,
        body: { status: 'CANCELLED', reason: 'Schedule changed' },
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.data.data.status, 'CANCELLED');

      const delRes = await apiRequest(srv.baseUrl, `/api/bookings/${id}`, {
        method: 'DELETE',
        token: clientToken,
      });
      assert.equal(delRes.status, 200);

      const afterDel = await apiRequest(srv.baseUrl, `/api/bookings/${id}`, { token: clientToken });
      assert.equal(afterDel.status, 404);
    });
  });
});
