import '../helpers/enforceTestEnv.js';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  prisma,
  startEphemeralServer,
  apiRequest,
  uniqueSuffix,
  uniqueRwandaPhone,
  createCleanupTracker,
  loginAccount,
} from '../helpers/apiTestHarness.js';

const TINY_PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n', 'utf8');

describe('Phase 2A Functional Tests: FT-010 (Admin Verification Queue, Users, Stats & Categories)', () => {
  let srv;
  let tracker;
  let adminToken;
  let adminUserId;
  let clientToken;
  let syntheticArtisanUserId;
  let syntheticArtisanProfileId;
  let syntheticArtisanToken;
  let syntheticCertId;
  let syntheticCatId;
  let syntheticUnusedCatId;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.token;
    adminUserId = adminLogin.data.data.user.id;

    // Synthetic Client
    const regCli = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft010_cli')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Client FT010',
        phone: uniqueRwandaPhone('078'),
        role: 'CLIENT',
      },
    });
    clientToken = regCli.data.data.token;
    tracker.trackUser(regCli.data.data.user.id);

    // Create a synthetic category for artisan + soft-deactivate testing
    const catSlug = `p2-cat-${Date.now()}`;
    const catRes = await apiRequest(srv.baseUrl, '/api/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: `Synthetic Trade ${Date.now()}`, slug: catSlug, description: 'Phase 2 test trade' },
    });
    assert.equal(catRes.status, 201);
    syntheticCatId = catRes.data.data.id;
    tracker.trackCategory(syntheticCatId);

    // Create synthetic PENDING artisan with explicit 16-digit NID linked to syntheticCatId
    const regArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft010_art')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Artisan FT010',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId: syntheticCatId,
        district: 'Huye',
        sector: 'Ngoma',
        startingPrice: 14000,
        nationalIdNumber: '1199660012345678',
      },
    });
    assert.equal(regArt.status, 201);
    syntheticArtisanToken = regArt.data.data.token;
    syntheticArtisanUserId = regArt.data.data.user.id;
    syntheticArtisanProfileId = regArt.data.data.user.artisanProfile.id;
    tracker.trackUser(syntheticArtisanUserId);
    tracker.trackArtisanProfile(syntheticArtisanProfileId);

    // Upload a synthetic certificate for verification test
    const certFd = new FormData();
    certFd.append('file', new Blob([TINY_PDF], { type: 'application/pdf' }), 'ft010_cert.pdf');
    certFd.append('title', 'RTB Masonry Cert');
    const certRes = await apiRequest(srv.baseUrl, '/api/artisans/me/certificates', {
      method: 'POST',
      token: syntheticArtisanToken,
      formData: certFd,
    });
    assert.equal(certRes.status, 201);
    syntheticCertId = certRes.data.data.id;
    tracker.trackUploadUrl(certRes.data.data.fileUrl);
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('FT-010: Admin RBAC, Queue, Unmasked NID, Approval/Rejection, User Suspension & Category Rules', () => {
    it('blocks non-admin (403) and unauthenticated (401) callers from admin endpoints', async () => {
      assert.equal((await apiRequest(srv.baseUrl, '/api/admin/stats')).status, 401);
      assert.equal((await apiRequest(srv.baseUrl, '/api/admin/stats', { token: clientToken })).status, 403);
      assert.equal((await apiRequest(srv.baseUrl, '/api/admin/artisans', { token: syntheticArtisanToken })).status, 403);
    });

    it('returns platform KPIs and unmasked 16-digit NID to ADMIN in verification queue (FR-ADMIN-001)', async () => {
      const stats = await apiRequest(srv.baseUrl, '/api/admin/stats', { token: adminToken });
      assert.equal(stats.status, 200);
      assert.equal(typeof stats.data.data.users.total, 'number');

      const queue = await apiRequest(srv.baseUrl, '/api/admin/artisans?status=PENDING&limit=100', {
        token: adminToken,
      });
      assert.equal(queue.status, 200);
      const target = queue.data.data.artisans.find((a) => a.id === syntheticArtisanProfileId);
      assert.ok(target, 'Synthetic pending artisan must appear in Admin queue');
      assert.equal(target.nationalIdNumber, '1199660012345678');
    });

    it('enforces rejectionReason >= 5 chars (400 vs 200) and approves artisan + certificate (FR-ADMIN-002)', async () => {
      const badRej = await apiRequest(srv.baseUrl, `/api/admin/artisans/${syntheticArtisanProfileId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'REJECTED', rejectionReason: 'bad' },
      });
      assert.equal(badRej.status, 400);

      const goodRej = await apiRequest(srv.baseUrl, `/api/admin/artisans/${syntheticArtisanProfileId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'REJECTED', rejectionReason: 'Missing reference letter' },
      });
      assert.equal(goodRej.status, 200);
      assert.equal(goodRej.data.data.verificationStatus, 'REJECTED');

      const approveArt = await apiRequest(srv.baseUrl, `/api/admin/artisans/${syntheticArtisanProfileId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'APPROVED', notes: 'Verified cleanly' },
      });
      assert.equal(approveArt.status, 200);
      assert.equal(approveArt.data.data.verificationStatus, 'APPROVED');

      // Certificate reject (short reason 400) -> approve (200)
      const badCertRej = await apiRequest(srv.baseUrl, `/api/admin/certificates/${syntheticCertId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'REJECTED', rejectionReason: 'no' },
      });
      assert.equal(badCertRej.status, 400);

      const approveCert = await apiRequest(srv.baseUrl, `/api/admin/certificates/${syntheticCertId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'APPROVED' },
      });
      assert.equal(approveCert.status, 200);
      assert.equal(approveCert.data.data.verificationStatus, 'APPROVED');
    });

    it('blocks Admin self-deactivation (400) and hides suspended approved artisan from public search (FR-ADMIN-003)', async () => {
      const selfDeact = await apiRequest(srv.baseUrl, `/api/admin/users/${adminUserId}/status`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false },
      });
      assert.equal(selfDeact.status, 400);

      // Suspend approved synthetic artisan
      const susp = await apiRequest(srv.baseUrl, `/api/admin/users/${syntheticArtisanUserId}/status`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false },
      });
      assert.equal(susp.status, 200);

      // Suspended artisan must disappear from public search
      const search = await apiRequest(srv.baseUrl, '/api/artisans?district=Huye&limit=50');
      assert.equal(search.status, 200);
      assert.equal(
        search.data.data.artisans.some((a) => a.id === syntheticArtisanProfileId),
        false
      );
    });

    it('soft-deactivates category linked to artisans vs hard-deletes unused category (FR-CAT-002, FR-CAT-003)', async () => {
      // Linked category -> soft-deactivated (isActive: false)
      const softDel = await apiRequest(srv.baseUrl, `/api/categories/${syntheticCatId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.equal(softDel.status, 200);
      assert.equal(softDel.data.data.isActive, false);

      // Unused category -> permanently deleted
      const unusedRes = await apiRequest(srv.baseUrl, '/api/categories', {
        method: 'POST',
        token: adminToken,
        body: { name: `Unused Trade ${Date.now()}`, slug: `unused-trade-${Date.now()}` },
      });
      assert.equal(unusedRes.status, 201);
      syntheticUnusedCatId = unusedRes.data.data.id;
      tracker.trackCategory(syntheticUnusedCatId);

      const hardDel = await apiRequest(srv.baseUrl, `/api/categories/${syntheticUnusedCatId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.equal(hardDel.status, 200);
      const gone = await prisma.category.findUnique({ where: { id: syntheticUnusedCatId } });
      assert.equal(gone, null);
    });
  });
});
