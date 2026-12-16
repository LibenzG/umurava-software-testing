import '../helpers/enforceTestEnv.js';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'os';
import { performance } from 'perf_hooks';
import jwt from 'jsonwebtoken';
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

const LIVE_DEV_API = 'http://localhost:5001';

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

function summarizeTimings(samplesMs) {
  const sorted = [...samplesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number((sum / sorted.length).toFixed(2)),
    p50Ms: Number(percentile(sorted, 50).toFixed(2)),
    p95Ms: Number(percentile(sorted, 95).toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

describe('Phase 3B Non-Functional Tests: NFT-001 (Security) & NFT-002 (Performance, Reliability, Integrity & Recovery)', () => {
  let srv;
  let tracker;
  let adminToken;
  let clientToken;
  let artisanToken;
  let artisanProfileId;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.token;

    const cat = await prisma.category.findFirst({ where: { isActive: true } });

    const rCli = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('nft_cli')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic NFT Client',
        phone: uniqueRwandaPhone('078'),
        role: 'CLIENT',
      },
    });
    assert.equal(rCli.status, 201);
    clientToken = rCli.data.data.token;
    tracker.trackUser(rCli.data.data.user.id);

    const rArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('nft_art')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic NFT Artisan',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId: cat.id,
        district: 'Gasabo',
        sector: 'Remera',
        priceType: 'HOURLY',
        startingPrice: 15000,
        nationalIdNumber: '1199440012345678',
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

  describe('NFT-001: Security (Headers, CORS, JWT Integrity, RBAC & PII Protection)', () => {
    it('sets Helmet security headers, hides X-Powered-By, and enforces strict CORS origin whitelist', async () => {
      const okOrigin = await fetch(`${srv.baseUrl}/api/health`, {
        headers: { Origin: 'http://localhost:5174' },
      });
      assert.equal(okOrigin.status, 200);
      assert.equal(okOrigin.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(okOrigin.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.equal(okOrigin.headers.get('x-powered-by'), null);
      assert.equal(okOrigin.headers.get('access-control-allow-origin'), 'http://localhost:5174');
      assert.ok(okOrigin.headers.get('content-security-policy'));

      const badOrigin = await fetch(`${srv.baseUrl}/api/health`, {
        headers: { Origin: 'http://evil-origin.example.com' },
      });
      assert.equal(badOrigin.headers.get('access-control-allow-origin'), null);
      assert.ok(badOrigin.status >= 400);
    });

    it('rejects missing, malformed, tampered-signature, and expired JWT tokens (401) and enforces RBAC', async () => {
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/me')).status, 401);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/me', { token: 'not-a-jwt' })).status, 401);

      const tampered = `${clientToken.slice(0, -4)}AAAA`;
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/me', { token: tampered })).status, 401);

      const expired = jwt.sign(
        { id: 'expired-user', email: 'e@test.rw', role: 'CLIENT' },
        process.env.JWT_SECRET,
        { expiresIn: -10 }
      );
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/me', { token: expired })).status, 401);

      // RBAC cross-role isolation
      assert.equal((await apiRequest(srv.baseUrl, '/api/admin/stats', { token: clientToken })).status, 403);
      assert.equal((await apiRequest(srv.baseUrl, '/api/admin/users', { token: artisanToken })).status, 403);
    });

    it('verifies public artisan search redacts PII (PASS) and audits DEF-002 PII phone exposure on pending /payment (FAIL)', async () => {
      // 1. Public search must never leak phone, NID, or passwordHash
      const pub = await apiRequest(srv.baseUrl, '/api/artisans?limit=50');
      assert.equal(pub.status, 200);
      for (const a of pub.data.data.artisans) {
        assert.equal('nationalIdNumber' in a, false);
        assert.equal('phone' in a.user, false);
        assert.equal('passwordHash' in a.user, false);
      }

      // 2. Pending booking payment endpoint PII exposure check (DEF-002 / FR-BOOK-007 / NFR-SEC-001)
      const bk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId,
          scheduledDate: futureDateString(36),
          startTime: '09:00',
          endTime: '10:00',
          jobDescription: 'NFT-001 PII exposure check',
          address: 'KG 30 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(bk.status, 201);
      tracker.trackBooking(bk.data.data.id);

      const payEndpoint = await apiRequest(srv.baseUrl, `/api/bookings/${bk.data.data.id}/payment`, {
        token: clientToken,
      });
      assert.equal(payEndpoint.status, 200);
      assert.equal(
        payEndpoint.data.data.artisan.phone,
        null,
        `NFT-001 SECURITY FAIL (DEF-002): GET /api/bookings/${bk.data.data.id}/payment exposed personal phone "${payEndpoint.data.data.artisan.phone}" on PENDING booking (violates FR-BOOK-007 & NFR-SEC-001)`
      );
    });
  });

  describe('NFT-002: Performance, Reliability, Data Integrity & Failure Recovery', () => {
    it('measures live API response times on http://localhost:5001 under sequential (30x) and concurrent (20x) workloads', async () => {
      const endpoints = [
        { name: 'GET /api/health', path: '/api/health', targetP95Ms: 50 },
        { name: 'GET /api/districts', path: '/api/districts', targetP95Ms: 500 },
        { name: 'GET /api/categories', path: '/api/categories', targetP95Ms: 500 },
        { name: 'GET /api/artisans?limit=10', path: '/api/artisans?limit=10', targetP95Ms: 500 },
      ];

      const sequentialResults = {};
      for (const ep of endpoints) {
        // Warmup 1 request (excluded from measured samples)
        const warm = await fetch(`${LIVE_DEV_API}${ep.path}`);
        assert.equal(warm.status, 200);

        const samples = [];
        for (let i = 0; i < 30; i += 1) {
          const t0 = performance.now();
          const r = await fetch(`${LIVE_DEV_API}${ep.path}`);
          await r.text();
          const dt = performance.now() - t0;
          assert.equal(r.status, 200);
          samples.push(dt);
        }
        sequentialResults[ep.name] = {
          ...summarizeTimings(samples),
          targetP95Ms: ep.targetP95Ms,
        };
      }

      // Concurrent 20-request burst against GET /api/artisans?limit=10
      const burstStart = performance.now();
      const burstPromises = Array.from({ length: 20 }, async () => {
        const t0 = performance.now();
        const r = await fetch(`${LIVE_DEV_API}/api/artisans?limit=10`);
        await r.text();
        return { status: r.status, ms: performance.now() - t0 };
      });
      const burst = await Promise.all(burstPromises);
      const burstWallMs = Number((performance.now() - burstStart).toFixed(2));
      assert.equal(burst.every((b) => b.status === 200), true);

      const metrics = {
        measuredAt: new Date().toISOString(),
        targetServer: LIVE_DEV_API,
        machine: {
          platform: `${os.type()} ${os.release()} (${os.arch()})`,
          cpuModel: os.cpus()[0]?.model || 'Unknown',
          logicalCores: os.cpus().length,
          totalRamGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
          nodeVersion: process.version,
        },
        sequential30x: sequentialResults,
        concurrent20xArtisans: {
          wallTimeMs: burstWallMs,
          successRatePct: 100,
          ...summarizeTimings(burst.map((b) => b.ms)),
          targetP95Ms: 2000,
        },
      };

      console.log('NFT_PERF_JSON_BEGIN');
      console.log(JSON.stringify(metrics, null, 2));
      console.log('NFT_PERF_JSON_END');

      // Assert reasonable academic SLA thresholds per SRS Sec. 5.1
      assert.ok(sequentialResults['GET /api/health'].p95Ms < 500, 'Health endpoint should stay fast');
      assert.ok(sequentialResults['GET /api/artisans?limit=10'].p95Ms < 500, 'Standard read p95 < 500 ms');
      assert.ok(metrics.concurrent20xArtisans.p95Ms < 2000, 'Concurrent 20x read p95 < 2000 ms');
    });

    it('verifies Reliability (50 repeated requests, zero 5xx) & Recovery from malformed JSON and failed payment retry', async () => {
      // 1. 50 repeated reads across live API -> 0 errors, deterministic category count
      let baselineCategoryCount = null;
      for (let i = 0; i < 50; i += 1) {
        const r = await fetch(`${LIVE_DEV_API}/api/categories`);
        assert.equal(r.status, 200);
        const json = await r.json();
        if (baselineCategoryCount === null) baselineCategoryCount = json.data.length;
        assert.equal(json.data.length, baselineCategoryCount);
      }

      // 2. Malformed JSON payload recovery (server stays alive & healthy)
      const badJsonRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"email": "broken-json',
      });
      assert.equal(badJsonRes.status, 400);
      const afterBadJson = await apiRequest(srv.baseUrl, '/api/health');
      assert.equal(afterBadJson.status, 200);

      // 3. Payment failure -> recovery retry on isolated seng8325_test.db
      const bk = await apiRequest(srv.baseUrl, '/api/bookings', {
        method: 'POST',
        token: clientToken,
        body: {
          artisanProfileId,
          scheduledDate: futureDateString(37),
          startTime: '11:00',
          endTime: '12:00',
          jobDescription: 'NFT-002 payment failure recovery check',
          address: 'KG 31 Ave',
          district: 'Gasabo',
        },
      });
      assert.equal(bk.status, 201);
      const bkId = bk.data.data.id;
      tracker.trackBooking(bkId);

      for (const status of ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED']) {
        assert.equal(
          (await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/status`, {
            method: 'PATCH',
            token: artisanToken,
            body: { status },
          })).status,
          200
        );
      }

      // Trigger deterministic failure (...000) -> 400, FAILED persisted in SQLite
      const failRes = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123000' },
      });
      assert.equal(failRes.status, 400);
      const failedRow = await prisma.payment.findUnique({ where: { bookingId: bkId } });
      assert.equal(failedRow.status, 'FAILED');

      // Recover cleanly with valid retry -> 200 PAID, failureReason cleared
      const recoverRes = await apiRequest(srv.baseUrl, `/api/bookings/${bkId}/payments/initiate`, {
        method: 'POST',
        token: clientToken,
        body: { method: 'MTN_MOMO', phoneNumber: '0788123456' },
      });
      assert.equal(recoverRes.status, 200);
      assert.equal(recoverRes.data.data.payment.status, 'PAID');
      const paidRow = await prisma.payment.findUnique({ where: { bookingId: bkId } });
      assert.equal(paidRow.status, 'PAID');
      assert.equal(paidRow.failureReason, null);
    });
  });
});
