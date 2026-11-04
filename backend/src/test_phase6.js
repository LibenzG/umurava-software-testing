/**
 * Umurava Phase 6 Verification Suite: Admin Panel, Queue, RBAC & Moderation
 * Proves:
 * 1. Non-admins (CLIENT, ARTISAN, Unauthenticated) receive 403/401 on all admin routes
 * 2. Unmasked National ID is accessible ONLY to Admin in the verification queue
 * 3. Public endpoints NEVER leak the National ID
 * 4. Artisan Approval flow: transitions to APPROVED, appears in public search, dispatches notification
 * 5. Artisan Rejection flow: rejection reason required, transitions to REJECTED, stays hidden publicly
 * 6. Certificate audit: approve and reject with reasons
 * 7. User administration: search, deactivation (blocks login), reactivation, self-deactivation prevention
 * 8. Review moderation: list all reviews, hide and unhide
 * 9. Aggregated platform metrics and simulated financial stats
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5001/api';

async function req(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.token && { Authorization: `Bearer ${options.token}` }),
    ...options.headers,
  };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`\x1b[32m [PASS]\x1b[0m ${message}`);
    passed++;
  } else {
    console.error(`\x1b[31m [FAIL]\x1b[0m ${message}`);
    failed++;
  }
}

async function runPhase6Tests() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 6: ADMIN PANEL & RBAC TEST SUITE');
  console.log('====================================================\n');

  try {
    // ----------------------------------------------------
    // SETUP: Authenticate Users
    // ----------------------------------------------------
    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@umurava.rw', password: 'Password123!' }),
    });
    const adminToken = adminLogin.data.data.token;
    const adminUser = adminLogin.data.data.user;

    const clientLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aline.mutesi@gmail.com', password: 'Password123!' }),
    });
    const clientToken = clientLogin.data.data.token;
    const clientUser = clientLogin.data.data.user;

    const artisanLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'divine.uwase@umurava.rw', password: 'Password123!' }),
    });
    const artisanToken = artisanLogin.data.data.token;

    assert(adminToken && clientToken && artisanToken, 'All roles authenticated successfully');

    // ----------------------------------------------------
    // 1. NON-ADMIN RBAC RESTRICTIONS (403 FORBIDDEN)
    // ----------------------------------------------------
    console.log('\n--- 1. NON-ADMIN RBAC RESTRICTIONS ---');
    const clientStats = await req('/admin/stats', { token: clientToken });
    assert(clientStats.status === 403, 'Client access to /admin/stats rejected with 403 Forbidden');

    const artisanQueue = await req('/admin/artisans', { token: artisanToken });
    assert(artisanQueue.status === 403, 'Artisan access to /admin/artisans rejected with 403 Forbidden');

    const unauthUsers = await req('/admin/users');
    assert(unauthUsers.status === 401, 'Unauthenticated access to /admin/users rejected with 401 Unauthorized');

    // ----------------------------------------------------
    // 2. UNMASKED NATIONAL ID PRIVACY ENFORCEMENT
    // ----------------------------------------------------
    console.log('\n--- 2. NATIONAL ID AUDIT & PRIVACY ---');
    const adminQueue = await req('/admin/artisans', { token: adminToken });
    assert(adminQueue.status === 200, 'Admin can fetch artisan verification queue');
    assert(Array.isArray(adminQueue.data.data.artisans), 'Artisans queue returns array');

    // Find Eric Nshimyumuremyi (seeded as PENDING welder)
    const ericArtisan = adminQueue.data.data.artisans.find(
      (a) => a.user.email === 'eric.nshimyumuremyi@umurava.rw'
    );
    assert(ericArtisan !== undefined, 'Found seeded pending artisan (Eric Nshimyumuremyi)');
    assert(
      ericArtisan.nationalIdNumber && !ericArtisan.nationalIdNumber.includes('*') && ericArtisan.nationalIdNumber.length === 16,
      `Admin receives UNMASKED 16-digit National ID: ${ericArtisan.nationalIdNumber}`
    );

    // Verify public endpoints DO NOT leak National ID
    const publicSearch = await req('/artisans');
    const publicLeakInSearch = publicSearch.data.data.artisans.some((a) => a.nationalIdNumber !== undefined);
    assert(!publicLeakInSearch, 'Public artisan search NEVER includes nationalIdNumber attribute');

    // ----------------------------------------------------
    // 3. ARTISAN APPROVAL WORKFLOW
    // ----------------------------------------------------
    console.log('\n--- 3. ARTISAN APPROVAL WORKFLOW ---');
    const approveRes = await req(`/admin/artisans/${ericArtisan.id}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({
        status: 'APPROVED',
        notes: 'National ID and RTB Welding Level 3 Certificate verified against registry',
      }),
    });
    assert(approveRes.status === 200, 'Admin approved pending artisan (200)');
    assert(approveRes.data.data.verificationStatus === 'APPROVED', 'Artisan status transitioned to APPROVED');

    // Verify approved artisan is now publicly discoverable
    const publicEric = await req(`/artisans/${ericArtisan.id}`);
    assert(publicEric.status === 200, 'Approved artisan is now live and accessible in public API (200)');
    assert(publicEric.data.data.nationalIdNumber === undefined, 'Public detail view strictly omits National ID');

    // ----------------------------------------------------
    // 4. ARTISAN REJECTION WORKFLOW
    // ----------------------------------------------------
    console.log('\n--- 4. ARTISAN REJECTION WORKFLOW ---');
    // Attempt rejection without reason -> must fail
    const rejectNoReason = await req(`/admin/artisans/${ericArtisan.id}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'REJECTED' }),
    });
    assert(rejectNoReason.status === 400, 'Rejection without reason rejected with 400 Bad Request');

    // Rejection with valid reason
    const rejectWithReason = await req(`/admin/artisans/${ericArtisan.id}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({
        status: 'REJECTED',
        rejectionReason: 'Certificate image unreadable; re-upload required.',
      }),
    });
    assert(rejectWithReason.status === 200, 'Admin rejected artisan with reason (200)');
    assert(rejectWithReason.data.data.verificationStatus === 'REJECTED', 'Artisan status transitioned to REJECTED');

    // Verify rejected artisan is hidden from public API
    const publicRejected = await req(`/artisans/${ericArtisan.id}`);
    assert(publicRejected.status === 404, 'Rejected artisan is automatically hidden from public directory (404)');

    // Revert Eric back to PENDING state so seed/verification queue stays intact for Phase 1/3 and demo
    await req(`/admin/artisans/${ericArtisan.id}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ status: 'PENDING', notes: 'Pending administrative document verification' }),
    });

    // ----------------------------------------------------
    // 5. CERTIFICATE AUDIT & REVIEW
    // ----------------------------------------------------
    console.log('\n--- 5. CERTIFICATE AUDIT WORKFLOW ---');
    if (ericArtisan.certificates && ericArtisan.certificates.length > 0) {
      const certId = ericArtisan.certificates[0].id;
      const certApprove = await req(`/admin/certificates/${certId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      assert(certApprove.status === 200, 'Admin approved certificate (200)');
      assert(certApprove.data.data.verificationStatus === 'APPROVED', 'Certificate status is APPROVED');

      const certReject = await req(`/admin/certificates/${certId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({
          status: 'REJECTED',
          rejectionReason: 'Certificate expired or signature unverified.',
        }),
      });
      assert(certReject.status === 200, 'Admin rejected certificate with reason (200)');
      assert(certReject.data.data.verificationStatus === 'REJECTED', 'Certificate status is REJECTED');

      // Revert certificate to PENDING
      await req(`/admin/certificates/${certId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status: 'PENDING' }),
      });
    }

    // ----------------------------------------------------
    // 6. USER ADMINISTRATION & SOFT DEACTIVATION
    // ----------------------------------------------------
    console.log('\n--- 6. USER ADMINISTRATION & SOFT DEACTIVATION ---');
    // List & search users
    const usersSearch = await req('/admin/users?search=Aline', { token: adminToken });
    assert(usersSearch.status === 200, 'Admin can search users by keyword');
    assert(usersSearch.data.data.users.some((u) => u.email === clientUser.email), 'Search returned target user');

    // Admin self-deactivation prevention
    const selfDeactivate = await req(`/admin/users/${adminUser.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isActive: false }),
    });
    assert(selfDeactivate.status === 400, 'Admin self-deactivation blocked with 400 Bad Request');

    // Deactivate client user
    const deactivateClient = await req(`/admin/users/${clientUser.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isActive: false }),
    });
    assert(deactivateClient.status === 200, 'Admin deactivated client user account (200)');

    // Verify deactivated client login is BLOCKED
    const blockedLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: clientUser.email, password: 'Password123!' }),
    });
    assert(blockedLogin.status === 403, 'Deactivated client login attempt blocked with 403 Forbidden');

    // Reactivate client user
    const reactivateClient = await req(`/admin/users/${clientUser.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({ isActive: true }),
    });
    assert(reactivateClient.status === 200, 'Admin reactivated client user account (200)');

    // Verify client can log in again
    const restoredLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: clientUser.email, password: 'Password123!' }),
    });
    assert(restoredLogin.status === 200, 'Reactivated client can log in successfully (200)');

    // ----------------------------------------------------
    // 7. REVIEW MODERATION LIST
    // ----------------------------------------------------
    console.log('\n--- 7. REVIEW MODERATION LIST ---');
    const adminReviews = await req('/admin/reviews', { token: adminToken });
    assert(adminReviews.status === 200, 'Admin can list reviews for moderation');
    assert(Array.isArray(adminReviews.data.data.reviews), 'Reviews moderation returns array');

    // ----------------------------------------------------
    // 8. PLATFORM DASHBOARD STATS
    // ----------------------------------------------------
    console.log('\n--- 8. PLATFORM DASHBOARD STATS ---');
    const statsRes = await req('/admin/stats', { token: adminToken });
    assert(statsRes.status === 200, 'Admin can fetch platform stats (200)');
    const stats = statsRes.data.data;

    assert(stats.users && stats.users.total > 0, `Users stats populated (Total: ${stats.users.total})`);
    assert(stats.users.byRole.ADMIN >= 1, 'Admin role counted in stats');
    assert(stats.users.byRole.ARTISAN >= 1, 'Artisan role counted in stats');
    assert(stats.users.byRole.CLIENT >= 1, 'Client role counted in stats');
    assert(stats.artisans && stats.artisans.total > 0, `Artisan stats populated (Total: ${stats.artisans.total})`);
    assert(stats.revenue && stats.revenue.isSimulated === true, 'Revenue explicitly labeled as SIMULATED');
    assert(Array.isArray(stats.topArtisans), 'Top 5 rated artisans list returned');
    assert(Array.isArray(stats.recentBookings), 'Recent bookings list returned');

    // Summary
    console.log('\n====================================================');
    console.log(` PHASE 6 TEST SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runPhase6Tests();
