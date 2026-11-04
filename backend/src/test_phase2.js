import http from 'http';
import app from './app.js';
import prisma from './config/prisma.js';

let server;
let baseUrl;

async function request(path, options = {}) {
  const url = `${baseUrl}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json();
  return { status: response.status, data };
}

async function runPhase2Tests() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 2: AUTH & ROLES TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName, detail = '') {
    total++;
    if (condition) {
      console.log(` [PASS] ${testName}`);
      passed++;
    } else {
      console.error(` [FAIL] ${testName}`);
      if (detail) console.error(`        Detail: ${detail}`);
      process.exitCode = 1;
    }
  }

  // Start temporary test server on random port
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    // Fetch an existing category for artisan tests
    const category = await prisma.category.findFirst();
    assert(category !== null, 'Found existing category for artisan registration');

    const timestamp = Date.now();
    const testClientEmail = `test.client.${timestamp}@gmail.com`;
    const testArtisanEmail = `test.artisan.${timestamp}@gmail.com`;
    const testClientPhone = `+250788${Math.floor(100000 + Math.random() * 900000)}`;
    const testArtisanPhone = `+250789${Math.floor(100000 + Math.random() * 900000)}`;

    // 1. Register Client Successfully
    const regClientRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: testClientEmail,
        password: 'Password123!',
        fullName: 'Test Client User',
        phone: testClientPhone,
        role: 'CLIENT',
      },
    });
    assert(
      regClientRes.status === 201 && regClientRes.data.success && regClientRes.data.data.token,
      'Register new CLIENT successfully',
      JSON.stringify(regClientRes.data)
    );
    assert(
      regClientRes.data.data.user.passwordHash === undefined,
      'Password hash is never leaked in registration response'
    );
    const clientToken = regClientRes.data.data.token;

    // 2. Register Artisan Successfully with ArtisanProfile
    const regArtisanRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: testArtisanEmail,
        password: 'Password123!',
        fullName: 'Test Artisan User',
        phone: testArtisanPhone,
        role: 'ARTISAN',
        categoryId: category.id,
        district: 'Gasabo',
        sector: 'Kimironko',
        yearsOfExperience: 5,
        priceType: 'HOURLY',
        startingPrice: 15000,
      },
    });
    assert(
      regArtisanRes.status === 201 &&
        regArtisanRes.data.data.user.artisanProfile !== null &&
        regArtisanRes.data.data.user.artisanProfile.verificationStatus === 'PENDING',
      'Register new ARTISAN creates ArtisanProfile with PENDING status',
      JSON.stringify(regArtisanRes.data)
    );
    const artisanToken = regArtisanRes.data.data.token;

    // 3. Reject Registration with Duplicate Email
    const dupEmailRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: testClientEmail,
        password: 'Password123!',
        fullName: 'Another Person',
        phone: '+250788000999',
        role: 'CLIENT',
      },
    });
    assert(
      dupEmailRes.status === 409 && !dupEmailRes.data.success,
      'Duplicate email rejected with HTTP 409'
    );

    // 4. Reject Registration with Weak Password
    const weakPassRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: `weak.${timestamp}@gmail.com`,
        password: 'simple', // < 8 chars and no number
        fullName: 'Weak Password User',
        phone: '+250788777666',
        role: 'CLIENT',
      },
    });
    assert(
      weakPassRes.status === 400 &&
        weakPassRes.data.errors &&
        weakPassRes.data.errors.some((e) => e.field.includes('password')),
      'Weak password (< 8 chars, missing number) rejected by Zod validation'
    );

    // 5. Reject Registration with Invalid Rwandan Phone
    const badPhoneRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: `badphone.${timestamp}@gmail.com`,
        password: 'Password123!',
        fullName: 'Bad Phone User',
        phone: '12345678', // Not a Rwandan phone
        role: 'CLIENT',
      },
    });
    assert(
      badPhoneRes.status === 400 &&
        badPhoneRes.data.errors &&
        badPhoneRes.data.errors.some((e) => e.field.includes('phone')),
      'Invalid Rwandan phone number rejected'
    );

    // 6. Security: Reject Attempt to Register as ADMIN
    const adminRegRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: `fakeadmin.${timestamp}@gmail.com`,
        password: 'Password123!',
        fullName: 'Hacker Admin',
        phone: '+250788999888',
        role: 'ADMIN',
      },
    });
    assert(
      adminRegRes.status === 400 && !adminRegRes.data.success,
      'Security: ADMIN role cannot be created through public registration endpoint'
    );

    // 7. Login Success with Valid Credentials
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: testClientEmail,
        password: 'Password123!',
      },
    });
    assert(
      loginRes.status === 200 && loginRes.data.success && loginRes.data.data.token,
      'Login success returns HTTP 200, JWT token, and sanitized user'
    );
    assert(
      loginRes.data.data.user.passwordHash === undefined,
      'Password hash is never included in login response'
    );

    // 8. Login Failure with Incorrect Password
    const wrongPassRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: testClientEmail,
        password: 'WrongPassword999!',
      },
    });
    assert(
      wrongPassRes.status === 401 &&
        wrongPassRes.data.message === 'Invalid email or password.',
      'Login failure with wrong password returns 401 and generic error message'
    );

    // 9. Login Failure with Non-Existent Email
    const unknownEmailRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'doesnotexist@gmail.com',
        password: 'Password123!',
      },
    });
    assert(
      unknownEmailRes.status === 401 &&
        unknownEmailRes.data.message === 'Invalid email or password.',
      'Login failure with non-existent email returns 401 and same generic error message'
    );

    // 10. Block Inactive User from Logging In
    const inactiveUser = await prisma.user.create({
      data: {
        email: `inactive.${timestamp}@gmail.com`,
        passwordHash: loginRes.data.data.user ? await (await import('bcryptjs')).default.hash('Password123!', 10) : '',
        fullName: 'Inactive User',
        phone: `+250782${Math.floor(100000 + Math.random() * 900000)}`,
        role: 'CLIENT',
        isActive: false, // Inactive account
      },
    });

    const inactiveLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: inactiveUser.email,
        password: 'Password123!',
      },
    });
    assert(
      inactiveLoginRes.status === 403 &&
        inactiveLoginRes.data.message.includes('inactive or has been deactivated'),
      'Inactive user is blocked with HTTP 403'
    );

    // 11. Block Soft-Deleted User from Logging In
    const deletedUser = await prisma.user.create({
      data: {
        email: `deleted.${timestamp}@gmail.com`,
        passwordHash: await (await import('bcryptjs')).default.hash('Password123!', 10),
        fullName: 'Deleted User',
        phone: `+250783${Math.floor(100000 + Math.random() * 900000)}`,
        role: 'CLIENT',
        isActive: true,
        deletedAt: new Date(), // Soft deleted
      },
    });

    const deletedLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: deletedUser.email,
        password: 'Password123!',
      },
    });
    assert(
      deletedLoginRes.status === 403,
      'Soft-deleted user is blocked with HTTP 403'
    );

    // 12. Authenticated Route: GET /api/auth/me
    const meRes = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert(
      meRes.status === 200 && meRes.data.data.user.email === testClientEmail,
      'GET /api/auth/me returns current authenticated user'
    );

    // 13. Missing Token Returns 401
    const noTokenRes = await request('/api/auth/me');
    assert(
      noTokenRes.status === 401 && !noTokenRes.data.success,
      'Protected route without token returns HTTP 401'
    );

    // 14. Invalid / Malformed Token Returns 401
    const badTokenRes = await request('/api/auth/me', {
      headers: { Authorization: 'Bearer this.is.an.invalid.token' },
    });
    assert(
      badTokenRes.status === 401 && !badTokenRes.data.success,
      'Protected route with invalid token returns HTTP 401'
    );

    // 15. Role Authorization: Client Accessing Client Endpoint
    const clientAccessClient = await request('/api/auth/test/client', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert(
      clientAccessClient.status === 200 && clientAccessClient.data.success,
      'CLIENT access to CLIENT-protected route returns HTTP 200'
    );

    // 16. Role Authorization: Client Accessing Artisan Endpoint Returns 403
    const clientAccessArtisan = await request('/api/auth/test/artisan', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert(
      clientAccessArtisan.status === 403 && !clientAccessArtisan.data.success,
      'CLIENT access to ARTISAN-protected route is denied with HTTP 403'
    );

    // 17. Role Authorization: Client Accessing Admin Endpoint Returns 403
    const clientAccessAdmin = await request('/api/auth/test/admin', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert(
      clientAccessAdmin.status === 403 && !clientAccessAdmin.data.success,
      'CLIENT access to ADMIN-protected route is denied with HTTP 403'
    );

    // 18. Role Authorization: Artisan Accessing Artisan Endpoint Returns 200
    const artisanAccessArtisan = await request('/api/auth/test/artisan', {
      headers: { Authorization: `Bearer ${artisanToken}` },
    });
    assert(
      artisanAccessArtisan.status === 200 && artisanAccessArtisan.data.success,
      'ARTISAN access to ARTISAN-protected route returns HTTP 200'
    );

    // 19. Role Authorization: Seeded Admin Accessing Admin Endpoint Returns 200
    const adminLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'admin@umurava.rw',
        password: 'Password123!',
      },
    });
    const adminToken = adminLoginRes.data.data.token;
    const adminAccessAdmin = await request('/api/auth/test/admin', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      adminAccessAdmin.status === 200 && adminAccessAdmin.data.success,
      'ADMIN access to ADMIN-protected route returns HTTP 200'
    );

    // 20. Update Profile (PATCH /api/auth/me)
    const updateRes = await request('/api/auth/me', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: {
        fullName: 'Updated Client Name',
      },
    });
    assert(
      updateRes.status === 200 &&
        updateRes.data.data.user.fullName === 'Updated Client Name',
      'PATCH /api/auth/me updates user profile name'
    );

    // 21. Change Password (POST /api/auth/change-password) & Verify Login with New Password
    const changePassRes = await request('/api/auth/change-password', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: {
        currentPassword: 'Password123!',
        newPassword: 'NewPassword2026!',
      },
    });
    assert(
      changePassRes.status === 200 && changePassRes.data.success,
      'POST /api/auth/change-password changes password successfully'
    );

    const newLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: testClientEmail,
        password: 'NewPassword2026!',
      },
    });
    assert(
      newLoginRes.status === 200 && newLoginRes.data.success,
      'Login with newly changed password succeeds'
    );

    console.log('\n====================================================');
    console.log(` SUMMARY: ${passed}/${total} PHASE 2 TESTS PASSED`);
    console.log('====================================================\n');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runPhase2Tests().catch(async (err) => {
  console.error('Fatal error in Phase 2 test suite:', err);
  if (server) server.close();
  await prisma.$disconnect();
  process.exit(1);
});
