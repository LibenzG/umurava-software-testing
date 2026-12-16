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

// Minimal valid 1x1 PNG binary buffer
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);
const TINY_PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n', 'utf8');

describe('Phase 2A Functional Tests: FT-003 & FT-004 (Artisan Search, Privacy, Profile & Uploads)', () => {
  let srv;
  let tracker;
  let adminToken;
  let categoryId;
  let pendingArtisanId;
  let pendingArtisanToken;
  let secondArtisanToken;
  let clientToken;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw');
    adminToken = adminLogin.data.data.token;

    const cat = await prisma.category.findFirst({ where: { isActive: true } });
    categoryId = cat.id;

    // Create synthetic PENDING artisan for FT-003 & FT-004
    const regArt = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft003_art1')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Pending Artisan',
        phone: uniqueRwandaPhone('078'),
        role: 'ARTISAN',
        categoryId,
        district: 'Gasabo',
        sector: 'Remera',
        startingPrice: 18000,
        yearsOfExperience: 5,
        nationalIdNumber: '1199770012345678',
      },
    });
    assert.equal(regArt.status, 201);
    pendingArtisanToken = regArt.data.data.token;
    pendingArtisanId = regArt.data.data.user.artisanProfile.id;
    tracker.trackUser(regArt.data.data.user.id);
    tracker.trackArtisanProfile(pendingArtisanId);

    // Second synthetic artisan for cross-owner portfolio delete check
    const regArt2 = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft004_art2')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Other Artisan',
        phone: uniqueRwandaPhone('079'),
        role: 'ARTISAN',
        categoryId,
        district: 'Kicukiro',
        sector: 'Kagarama',
        startingPrice: 20000,
      },
    });
    assert.equal(regArt2.status, 201);
    secondArtisanToken = regArt2.data.data.token;
    tracker.trackUser(regArt2.data.data.user.id);
    tracker.trackArtisanProfile(regArt2.data.data.user.artisanProfile.id);

    // Synthetic client for RBAC upload check
    const regCli = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: `${uniqueSuffix('ft004_cli')}@test.umurava.rw`,
        password: 'Password123!',
        fullName: 'Synthetic Client FT004',
        phone: uniqueRwandaPhone('072'),
        role: 'CLIENT',
      },
    });
    assert.equal(regCli.status, 201);
    clientToken = regCli.data.data.token;
    tracker.trackUser(regCli.data.data.user.id);
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('FT-003: Artisan Search, Filtering, Pagination, Districts & Public Privacy (FR-SEARCH-001..004)', () => {
    it('returns only APPROVED active artisans, excludes PENDING artisan, and suppresses PII fields', async () => {
      const res = await apiRequest(srv.baseUrl, '/api/artisans?limit=50');
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);

      const list = res.data.data.artisans;
      assert.ok(Array.isArray(list) && list.length > 0);
      assert.equal(
        list.some((a) => a.id === pendingArtisanId),
        false,
        'PENDING artisan must never appear in public search'
      );

      for (const a of list) {
        assert.equal(a.verificationStatus, 'APPROVED');
        assert.equal('nationalIdNumber' in a, false);
        assert.equal('verificationNotes' in a, false);
        assert.equal('phone' in a.user, false);
        assert.equal('passwordHash' in a.user, false);
      }
    });

    it('filters by district and price bounds, rejects invalid district (400), and returns 404 for pending artisan detail', async () => {
      const byDistrict = await apiRequest(srv.baseUrl, '/api/artisans?district=Gasabo&minPrice=5000&maxPrice=50000');
      assert.equal(byDistrict.status, 200);
      for (const a of byDistrict.data.data.artisans) {
        assert.equal(a.district, 'Gasabo');
        assert.ok(a.startingPrice >= 5000 && a.startingPrice <= 50000);
      }

      const badDistrict = await apiRequest(srv.baseUrl, '/api/artisans?district=Nairobi');
      assert.equal(badDistrict.status, 400);

      const pendingDetail = await apiRequest(srv.baseUrl, `/api/artisans/${pendingArtisanId}`);
      assert.equal(pendingDetail.status, 404);

      // Approved artisan detail suppresses phone & NID
      const approved = byDistrict.data.data.artisans[0];
      if (approved) {
        const detail = await apiRequest(srv.baseUrl, `/api/artisans/${approved.id}`);
        assert.equal(detail.status, 200);
        assert.equal('nationalIdNumber' in detail.data.data, false);
        assert.equal('phone' in detail.data.data.user, false);
      }
    });

    it('returns all 30 official Rwandan districts grouped by 5 provinces from GET /api/districts', async () => {
      const res = await apiRequest(srv.baseUrl, '/api/districts');
      assert.equal(res.status, 200);
      assert.equal(res.data.data.allDistricts.length, 30);
      assert.equal(Object.keys(res.data.data.provinces).length, 5);
    });
  });

  describe('FT-004: Artisan Profile Updates, Auto-Reset, Portfolio & Certificate Uploads (FR-ART-001..004)', () => {
    let uploadedPortfolioId;

    it('updates artisan profile and auto-resets REJECTED profile back to PENDING on bio/NID edit (FR-ART-002)', async () => {
      // Admin rejects synthetic artisan first
      const rej = await apiRequest(srv.baseUrl, `/api/admin/artisans/${pendingArtisanId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'REJECTED', rejectionReason: 'Incomplete bio details for verification' },
      });
      assert.equal(rej.status, 200);
      assert.equal(rej.data.data.verificationStatus, 'REJECTED');

      // Artisan edits bio -> should auto-reset to PENDING
      const patch = await apiRequest(srv.baseUrl, '/api/artisans/me', {
        method: 'PATCH',
        token: pendingArtisanToken,
        body: { bio: 'Certified master electrical technician with 5 years experience in Kigali.' },
      });
      assert.equal(patch.status, 200);
      assert.equal(
        patch.data.data.verificationStatus,
        'PENDING',
        `DEF-011 CONFIRMED: PATCH /api/artisans/me left REJECTED artisan in "${patch.data.data.verificationStatus}" instead of auto-resetting to PENDING (violates FR-ART-002)`
      );
    });

    it('uploads valid PNG portfolio image (201), blocks outsider/client delete/upload (403), and deletes owned image (200)', async () => {
      const fd = new FormData();
      fd.append('image', new Blob([TINY_PNG], { type: 'image/png' }), 'test_work.png');
      fd.append('title', 'Panel Upgrade');

      const up = await apiRequest(srv.baseUrl, '/api/artisans/me/portfolio', {
        method: 'POST',
        token: pendingArtisanToken,
        formData: fd,
      });
      assert.equal(up.status, 201);
      assert.match(up.data.data.imageUrl, /^\/uploads\/portfolios\//);
      uploadedPortfolioId = up.data.data.id;
      tracker.trackUploadUrl(up.data.data.imageUrl);

      // Client cannot upload portfolio
      const fdCli = new FormData();
      fdCli.append('image', new Blob([TINY_PNG], { type: 'image/png' }), 'cli.png');
      const cliUp = await apiRequest(srv.baseUrl, '/api/artisans/me/portfolio', {
        method: 'POST',
        token: clientToken,
        formData: fdCli,
      });
      assert.equal(cliUp.status, 403);

      // Second artisan cannot delete first artisan's portfolio image
      const otherDel = await apiRequest(srv.baseUrl, `/api/artisans/me/portfolio/${uploadedPortfolioId}`, {
        method: 'DELETE',
        token: secondArtisanToken,
      });
      assert.equal(otherDel.status, 403);

      // Owner deletes portfolio image cleanly
      const ownerDel = await apiRequest(srv.baseUrl, `/api/artisans/me/portfolio/${uploadedPortfolioId}`, {
        method: 'DELETE',
        token: pendingArtisanToken,
      });
      assert.equal(ownerDel.status, 200);
    });

    it('uploads valid PDF certificate (201 PENDING) and rejects disallowed MIME (.txt) & >5 MB oversized file (400)', async () => {
      const certFd = new FormData();
      certFd.append('file', new Blob([TINY_PDF], { type: 'application/pdf' }), 'rtb_cert.pdf');
      certFd.append('title', 'RTB Electrical Level 4');
      certFd.append('issuingOrg', 'Rwanda TVET Board');
      certFd.append('issueYear', '2023');

      const certRes = await apiRequest(srv.baseUrl, '/api/artisans/me/certificates', {
        method: 'POST',
        token: pendingArtisanToken,
        formData: certFd,
      });
      assert.equal(certRes.status, 201);
      assert.equal(certRes.data.data.verificationStatus, 'PENDING');
      tracker.trackUploadUrl(certRes.data.data.fileUrl);

      // Invalid MIME type (.txt) on portfolio upload
      const badMimeFd = new FormData();
      badMimeFd.append('image', new Blob(['plain text not image'], { type: 'text/plain' }), 'bad.txt');
      const badMime = await apiRequest(srv.baseUrl, '/api/artisans/me/portfolio', {
        method: 'POST',
        token: pendingArtisanToken,
        formData: badMimeFd,
      });
      assert.equal(badMime.status, 400);

      // Oversized > 5 MB buffer on portfolio upload
      const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x41);
      const bigFd = new FormData();
      bigFd.append('image', new Blob([bigBuf], { type: 'image/png' }), 'oversize.png');
      const bigRes = await apiRequest(srv.baseUrl, '/api/artisans/me/portfolio', {
        method: 'POST',
        token: pendingArtisanToken,
        formData: bigFd,
      });
      assert.equal(bigRes.status, 400);
    });
  });
});
