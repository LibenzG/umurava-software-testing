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

describe('Phase 2A Functional Tests: FT-007, FT-008 & FT-009 (Payments, Chat & Reviews)', () => {
  let srv;
  let tracker;
  let adminToken;
  let clientToken;
  let outsiderToken;
  let artisanToken;
  let artisanProfileId;

  let momoBookingId;
  let cashBookingId;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    adminToken = adminLogin.data.data.token;
    const cat = await prisma.category.findFirst({ where: { isActive: true } });

    // Synthetic Client
    const regCli = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft789_cli')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Client FT789',
        phone: uniqueRwandaPhone('078'),
        role: 'CLIENT',
      },
    });
    clientToken = regCli.data.data.token;
    tracker.trackUser(regCli.data.data.user.id);

    // Synthetic Outsider Client
    const regOut = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft789_out')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Outsider',
        phone: uniqueRwandaPhone('073'),
        role: 'CLIENT',
      },
    });
    outsiderToken = regOut.data.data.token;
    tracker.trackUser(regOut.data.data.user.id);

    // Synthetic Approved Artisan (0 existing reviews -> clean rating math!)
    const regArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft789_art')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Artisan FT789',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId: cat.id,
        district: 'Gasabo',
        sector: 'Kacyiru',
        priceType: 'HOURLY',
        startingPrice: 15000,
      },
    });
    artisanToken = regArt.data.data.token;
    artisanProfileId = regArt.data.data.user.artisanProfile.id;
    tracker.trackUser(regArt.data.data.user.id);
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

    // Create 2 bookings on separate future dates
    const b1 = await apiRequest(srv.baseUrl, '/api/bookings', {
      method: 'POST',
      token: clientToken,
      body: {
        artisanProfileId,
        scheduledDate: futureDateString(24),
        startTime: '09:00',
        endTime: '11:00', // 2 hrs -> 30,000 RWF
        jobDescription: 'Wiring work for MoMo & chat test',
        address: 'KG 7 Ave',
        district: 'Gasabo',
      },
    });
    assert.equal(b1.status, 201);
    momoBookingId = b1.data.data.id;
    tracker.trackBooking(momoBookingId);

    const b2 = await apiRequest(srv.baseUrl, '/api/bookings', {
      method: 'POST',
      token: clientToken,
      body: {
        artisanProfileId,
        scheduledDate: futureDateString(25),
        startTime: '13:00',
        endTime: '14:00', // 1 hr -> 15,000 RWF
        jobDescription: 'Socket repair for Cash test',
        address: 'KG 7 Ave',
        district: 'Gasabo',
      },
    });
    assert.equal(b2.status, 201);
    cashBookingId = b2.data.data.id;
    tracker.trackBooking(cashBookingId);
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('FT-008: In-App Booking Chat, Status Gating, XSS Escaping & Read-Only Rules (FR-CHAT-001..002)', () => {
    it('blocks chat while PENDING (400), blocks outsider (403), escapes XSS when ACCEPTED, and enforces ADMIN read-only', async () => {
      // Blocked while PENDING
      const pendingSend = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        method: 'POST',
        token: clientToken,
        body: { content: 'Too early message' },
      });
      assert.equal(pendingSend.status, 400);

      // Accept booking -> chat opens
      await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/status`, {
        method: 'PATCH',
        token: artisanToken,
        body: { status: 'ACCEPTED' },
      });

      // Outsider blocked
      const outsiderSend = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        method: 'POST',
        token: outsiderToken,
        body: { content: 'Intruder message' },
      });
      assert.equal(outsiderSend.status, 403);

      // Admin cannot post (read-only), but CAN read (200)
      const adminPost = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        method: 'POST',
        token: adminToken,
        body: { content: 'Admin trying to chat' },
      });
      assert.equal(adminPost.status, 403);

      // Client sends XSS payload -> stored HTML-escaped
      const xssSend = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        method: 'POST',
        token: clientToken,
        body: { content: '<script>alert("xss")</script> Hello artisan' },
      });
      assert.equal(xssSend.status, 201);
      assert.ok(xssSend.data.data.content.includes('&lt;script&gt;'));
      assert.equal(xssSend.data.data.content.includes('<script>'), false);

      // Admin reads messages with isReadOnly: true
      const adminGet = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        token: adminToken,
      });
      assert.equal(adminGet.status, 200);
      assert.equal(adminGet.data.data.chatMetadata.isReadOnly, true);
      assert.equal(adminGet.data.data.messages.length, 1);

      // Artisan marks incoming messages read
      const markRead = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages/read`, {
        method: 'PATCH',
        token: artisanToken,
      });
      assert.equal(markRead.status, 200);
    });
  });

  describe('FT-007: Simulated Payments — MTN MoMo, Airtel, Failure, Tamper, Double-Pay & Cash (FR-PAY-001..004)', () => {
    it('blocks premature payment before COMPLETED (400), then rejects carrier mismatch & simulated failure', async () => {
      // Currently ACCEPTED -> payment must be blocked
      const earlyPay = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123456' },
      });
      assert.equal(earlyPay.status, 400);

      // Transition momoBookingId to IN_PROGRESS -> COMPLETED
      await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/status`, {
        method: 'PATCH',
        token: artisanToken,
        body: { status: 'IN_PROGRESS' },
      });
      await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/status`, {
        method: 'PATCH',
        token: artisanToken,
        body: { status: 'COMPLETED' },
      });

      // Verify chat is now read-only after COMPLETED (FT-008)
      const postCompleteChat = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/messages`, {
        method: 'POST',
        token: clientToken,
        body: { content: 'After completion' },
      });
      assert.equal(postCompleteChat.status, 400);

      // Carrier mismatch: Airtel 072 prefix with MTN_MOMO
      const mismatch = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0722123456' },
      });
      assert.equal(mismatch.status, 400);

      // Deterministic failure simulation via ...000 phone suffix
      const failSim = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123000' },
      });
      assert.equal(failSim.status, 400);
    });

    it('succeeds on valid MTN_MOMO retry, ignores tampered amount, and blocks double payment (400)', async () => {
      const payOk = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123456', amount: 1 }, // tampered amount: 1
      });
      assert.equal(payOk.status, 200);
      assert.equal(payOk.data.data.payment.status, 'PAID');
      assert.equal(payOk.data.data.payment.amount, 30000); // server-enforced agreedPrice
      assert.equal(payOk.data.data.payment.simulated, true);

      // Double-payment blocked
      const doublePay = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123456' },
      });
      assert.equal(doublePay.status, 400);
    });

    it('enforces two-step CASH initiation (PENDING) and assigned-artisan-only confirmation (PAID)', async () => {
      // Advance cashBookingId to COMPLETED
      for (const status of ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED']) {
        const tr = await apiRequest(srv.baseUrl, `/api/bookings/${cashBookingId}/status`, {
          method: 'PATCH',
          token: artisanToken,
          body: { status },
        });
        assert.equal(tr.status, 200);
      }

      const initCash = await apiRequest(srv.baseUrl, `/api/bookings/${cashBookingId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'CASH' },
      });
      assert.equal(initCash.status, 200);
      assert.equal(initCash.data.data.payment.status, 'PENDING');

      // Client cannot confirm cash receipt (403)
      const cliConfirm = await apiRequest(srv.baseUrl, `/api/bookings/${cashBookingId}/payments/confirm-cash`, {
        method: 'POST',
        token: clientToken,
        body: { notes: 'Client trying to confirm' },
      });
      assert.equal(cliConfirm.status, 403);

      // Assigned artisan confirms cash receipt -> PAID
      const artConfirm = await apiRequest(srv.baseUrl, `/api/bookings/${cashBookingId}/payments/confirm-cash`, {
        method: 'POST',
        token: artisanToken,
        body: { notes: 'Cash received on site' },
      });
      assert.equal(artConfirm.status, 200);
      assert.equal(artConfirm.data.data.payment.status, 'PAID');

      // GET /api/payments returns payment history for client
      const hist = await apiRequest(srv.baseUrl, '/api/payments', { token: clientToken });
      assert.equal(hist.status, 200);
      assert.ok(hist.data.data.payments.length >= 2);
    });
  });

  describe('FT-009: Reviews, Uniqueness, Artisan Reply & Admin Hide Rating Recalculation (FR-REV-001..003)', () => {
    let reviewId;

    it('blocks review before COMPLETED (400), accepts single review (201), and blocks duplicate review', async () => {
      // Create a PENDING booking to verify premature review rejection
      const pendingBk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId,
          scheduledDate: futureDateString(26),
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'Pending booking for review gate test',
          address: 'KG 9 St',
          district: 'Gasabo',
        },
      });
      assert.equal(pendingBk.status, 201);
      tracker.trackBooking(pendingBk.data.data.id);

      const earlyRev = await apiRequest(srv.baseUrl, `/api/bookings/${pendingBk.data.data.id}/reviews`, {
        method: 'POST',
        token: clientToken,
        body: { rating: 5, comment: 'Trying to review before job is done' },
      });
      assert.equal(earlyRev.status, 400);

      // Submit valid 5-star review on COMPLETED booking
      const revOk = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/reviews`, {
        method: 'POST',
        token: clientToken,
        body: { rating: 5, comment: 'Punctual, safe wiring and very professional!' },
      });
      assert.equal(revOk.status, 201);
      assert.equal(revOk.data.data.updatedStats.averageRating, 5);
      assert.equal(revOk.data.data.updatedStats.totalReviews, 1);
      reviewId = revOk.data.data.review.id;

      // Duplicate review on same booking rejected (400)
      const dupRev = await apiRequest(srv.baseUrl, `/api/bookings/${momoBookingId}/reviews`, {
        method: 'POST',
        token: clientToken,
        body: { rating: 4, comment: 'Trying to submit a second review' },
      });
      assert.equal(dupRev.status, 400);
    });

    it('allows single artisan reply and recalculates averageRating to 0.0 when Admin hides sole review', async () => {
      const replyOk = await apiRequest(srv.baseUrl, `/api/reviews/${reviewId}/reply`, {
        method: 'POST',
        token: artisanToken,
        body: { reply: 'Thank you for trusting Umurava!' },
      });
      assert.equal(replyOk.status, 200);

      // Duplicate reply blocked
      const dupReply = await apiRequest(srv.baseUrl, `/api/reviews/${reviewId}/reply`, {
        method: 'POST',
        token: artisanToken,
        body: { reply: 'Second reply attempt' },
      });
      assert.equal(dupReply.status, 400);

      // Admin hides sole review -> zero-division safe averageRating === 0.0, totalReviews === 0
      const hideRes = await apiRequest(srv.baseUrl, `/api/reviews/${reviewId}/hide`, {
        method: 'PATCH',
        token: adminToken,
        body: { isHidden: true, reason: 'Moderation test' },
      });
      assert.equal(hideRes.status, 200);
      assert.equal(hideRes.data.data.updatedStats.averageRating, 0);
      assert.equal(hideRes.data.data.updatedStats.totalReviews, 0);

      // Admin unhides review -> restores 5.0 / 1
      const unhideRes = await apiRequest(srv.baseUrl, `/api/reviews/${reviewId}/hide`, {
        method: 'PATCH',
        token: adminToken,
        body: { isHidden: false },
      });
      assert.equal(unhideRes.status, 200);
      assert.equal(unhideRes.data.data.updatedStats.averageRating, 5);
      assert.equal(unhideRes.data.data.updatedStats.totalReviews, 1);
    });
  });
});
