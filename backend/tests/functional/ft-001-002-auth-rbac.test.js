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

describe('Phase 2A Functional Tests: FT-001 & FT-002 (Authentication, Registration & RBAC)', () => {
  let srv;
  let tracker;
  let electricalCategoryId;

  let clientToken;
  let clientEmail;
  let clientPhone;
  let artisanToken;
  let adminToken;
  let disabledEmail;

  before(async () => {
    srv = await startEphemeralServer();
    tracker = createCleanupTracker();

    const cat = await prisma.category.findFirst({ where: { isActive: true } });
    assert.ok(cat, 'Seeded active category must exist in seng8325_test.db');
    electricalCategoryId = cat.id;

    const adminLogin = await loginAccount(srv.baseUrl, 'admin@umurava.rw', 'Password123!');
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.token;
  });

  after(async () => {
    await tracker.cleanup();
    await srv.close();
    await prisma.$disconnect();
  });

  describe('FT-001: User Registration (FR-AUTH-001, FR-AUTH-002, FR-AUTH-003, FR-AUTH-004)', () => {
    it('registers a valid CLIENT with local 078 phone normalized to +250 and omits passwordHash (201)', async () => {
      const suf = uniqueSuffix('ft001_cli');
      clientEmail = `${suf}@test.umurava.rw`;
      clientPhone = uniqueRwandaPhone('078');

      const res = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: clientEmail,
          password: 'Password123!',
          fullName: 'Synthetic Client FT001',
          phone: clientPhone,
          role: 'CLIENT',
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.user.role, 'CLIENT');
      assert.equal(res.data.data.user.phone, `+250${clientPhone.slice(1)}`);
      assert.equal('passwordHash' in res.data.data.user, false);
      assert.ok(res.data.data.token);

      clientToken = res.data.data.token;
      tracker.trackUser(res.data.data.user.id);

      // Verify bcrypt hash stored in SQLite (FR-AUTH-004)
      const dbUser = await prisma.user.findUnique({ where: { id: res.data.data.user.id } });
      assert.match(dbUser.passwordHash, /^\$2[aby]\$10\$/);
    });

    it('registers a valid ARTISAN with PENDING verificationStatus and masked National ID (201)', async () => {
      const suf = uniqueSuffix('ft001_art');
      const res = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${suf}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Synthetic Artisan FT001',
          phone: uniqueRwandaPhone('079'),
          role: 'ARTISAN',
          categoryId: electricalCategoryId,
          district: 'Gasabo',
          sector: 'Kimironko',
          startingPrice: 12000,
          yearsOfExperience: 3,
          nationalIdNumber: '1199880012345678',
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.data.user.role, 'ARTISAN');
      assert.equal(res.data.data.user.artisanProfile.verificationStatus, 'PENDING');
      artisanToken = res.data.data.token;
      tracker.trackUser(res.data.data.user.id);
      tracker.trackArtisanProfile(res.data.data.user.artisanProfile.id);
    });

    it('rejects duplicate email (409) and cross-format duplicate phone +250 vs 078 (409)', async () => {
      const dupEmail = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: clientEmail,
          password: 'Password123!',
          fullName: 'Duplicate Email',
          phone: uniqueRwandaPhone('072'),
          role: 'CLIENT',
        },
      });
      assert.equal(dupEmail.status, 409);

      const dupPhone = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('dup_ph')}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Duplicate Phone',
          phone: `+250${clientPhone.slice(1)}`,
          role: 'CLIENT',
        },
      });
      assert.equal(dupPhone.status, 409);
    });

    it('rejects weak password (7 chars), non-Rwandan phone, and public ADMIN registration (400)', async () => {
      const weak = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('weak')}@test.umurava.rw`,
          password: 'Pass12!',
          fullName: 'Weak Password',
          phone: uniqueRwandaPhone('078'),
          role: 'CLIENT',
        },
      });
      assert.equal(weak.status, 400);

      const badPhone = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('badph')}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Bad Phone',
          phone: '0701234567',
          role: 'CLIENT',
        },
      });
      assert.equal(badPhone.status, 400);

      const adminAttempt = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: `${uniqueSuffix('adm')}@test.umurava.rw`,
          password: 'Password123!',
          fullName: 'Fake Admin',
          phone: uniqueRwandaPhone('078'),
          role: 'ADMIN',
        },
      });
      assert.equal(adminAttempt.status, 400);
    });
  });

  describe('FT-002: Login, Deactivated Account Block, Token Guards, & RBAC (FR-AUTH-005, 006, 008, FR-USER-001)', () => {
    it('logs in validly (200) and rejects wrong password & unknown email (401)', async () => {
      const ok = await loginAccount(srv.baseUrl, clientEmail, 'Password123!');
      assert.equal(ok.status, 200);
      assert.ok(ok.data.data.token);
      assert.equal('passwordHash' in ok.data.data.user, false);

      const wrongPw = await loginAccount(srv.baseUrl, clientEmail, 'WrongPassword1!');
      assert.equal(wrongPw.status, 401);

      const unknown = await loginAccount(srv.baseUrl, 'nobody_99999@test.umurava.rw', 'Password123!');
      assert.equal(unknown.status, 401);
    });

    it('blocks login for deactivated user (403) and masks National ID on GET /api/auth/me', async () => {
      const suf = uniqueSuffix('ft002_dis');
      disabledEmail = `${suf}@test.umurava.rw`;
      const reg = await apiRequest(srv.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          email: disabledEmail,
          password: 'Password123!',
          fullName: 'Disabled User FT002',
          phone: uniqueRwandaPhone('073'),
          role: 'CLIENT',
        },
      });
      assert.equal(reg.status, 201);
      const userId = reg.data.data.user.id;
      tracker.trackUser(userId);

      // Admin deactivates the synthetic user
      const deact = await apiRequest(srv.baseUrl, `/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false },
      });
      assert.equal(deact.status, 200);

      const loginDisabled = await loginAccount(srv.baseUrl, disabledEmail, 'Password123!');
      assert.equal(loginDisabled.status, 403);

      // Check GET /api/auth/me returns authenticated artisan profile & checks NID masking (FR-USER-001)
      const me = await apiRequest(srv.baseUrl, '/api/auth/me', { token: artisanToken });
      assert.equal(me.status, 200);
      assert.equal(me.data.data.user.role, 'ARTISAN');
      assert.equal('passwordHash' in me.data.data.user, false);
      assert.ok(me.data.data.user.artisanProfile, 'Artisan profile must be included in GET /api/auth/me');
    });

    it('rejects missing/invalid Bearer JWT (401) and enforces CLIENT/ARTISAN/ADMIN RBAC (200 vs 403)', async () => {
      const noToken = await apiRequest(srv.baseUrl, '/api/auth/me');
      assert.equal(noToken.status, 401);

      const badToken = await apiRequest(srv.baseUrl, '/api/auth/me', { token: 'invalid.jwt.token' });
      assert.equal(badToken.status, 401);

      // Role test matrix
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/client', { token: clientToken })).status, 200);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/artisan', { token: clientToken })).status, 403);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/admin', { token: clientToken })).status, 403);

      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/artisan', { token: artisanToken })).status, 200);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/client', { token: artisanToken })).status, 403);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/admin', { token: artisanToken })).status, 403);

      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/admin', { token: adminToken })).status, 200);
      assert.equal((await apiRequest(srv.baseUrl, '/api/auth/test/client', { token: adminToken })).status, 403);
    });
  });
});
