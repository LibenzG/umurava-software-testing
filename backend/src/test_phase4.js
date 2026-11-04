/**
 * Umurava Phase 4 Verification Suite: Availability & Bookings Engine
 * Tests availability calculation, date exclusions, booking creation, double-booking prevention,
 * strict status transitions, role authorization, phone privacy, notifications, and soft-delete.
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

async function runPhase4Tests() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 4: AVAILABILITY & BOOKINGS TEST SUITE');
  console.log('====================================================\n');

  try {
    // 1. Authenticate sample users
    // Admin
    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@umurava.rw', password: 'Password123!' }),
    });
    const adminToken = adminLogin.data.data.token;

    // Artisan: Jean-Luc Habimana (Electrician)
    const artisanLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'jeanluc.habimana@umurava.rw', password: 'Password123!' }),
    });
    const artisanToken = artisanLogin.data.data.token;
    const artisanId = artisanLogin.data.data.user.artisanProfile.id;

    // Artisan 2: Divine Uwase (Tailor)
    const artisan2Login = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'divine.uwase@umurava.rw', password: 'Password123!' }),
    });
    const artisan2Token = artisan2Login.data.data.token;
    const artisan2Id = artisan2Login.data.data.user.artisanProfile.id;

    // Client: Aline Mutesi
    const clientLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aline.mutesi@gmail.com', password: 'Password123!' }),
    });
    const clientToken = clientLogin.data.data.token;

    // Second Client: Christian Kwizera
    const client2Login = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'christian.kwizera@gmail.com', password: 'Password123!' }),
    });
    const client2Token = client2Login.data.data.token;

    assert(adminToken && artisanToken && clientToken && client2Token, 'Sample users logged in successfully');

    // Calculate a future test date (a random future Tuesday 2 to 25 weeks out to avoid collision across repeated runs)
    const today = new Date();
    const testDate = new Date();
    const randomWeeks = Math.floor(Math.random() * 20) + 3;
    testDate.setDate(today.getDate() + (randomWeeks * 7));
    const dayDiff = (2 - testDate.getDay() + 7) % 7;
    testDate.setDate(testDate.getDate() + (dayDiff === 0 ? 7 : dayDiff));
    const futureDateStr = testDate.toISOString().split('T')[0];

    // --- PART 1: AVAILABILITY ENGINE ---
    console.log('\n--- 1. Availability & Schedule Query ---');

    // 1.1 Query public availability for future Tuesday
    const availRes = await req(`/artisans/${artisanId}/availability?date=${futureDateStr}`);
    assert(availRes.status === 200, 'Public availability query returns HTTP 200');
    assert(availRes.data.data.isAvailable === true, 'Artisan is available on scheduled weekday');
    assert(Array.isArray(availRes.data.data.freeWindows), 'Returns free time windows array');
    assert(availRes.data.data.freeWindows.length > 0, 'Has at least one free window');

    // 1.2 Artisan self-management of schedule
    const mySchedRes = await req('/artisans/me/availability', { token: artisanToken });
    assert(mySchedRes.status === 200, 'Artisan can fetch their schedule & exclusions');
    assert(Array.isArray(mySchedRes.data.data.weeklySlots), 'Returns weekly slots');

    // 1.3 Add a Date Exclusion (Day Off)
    const exclusionDate = new Date(testDate);
    exclusionDate.setDate(exclusionDate.getDate() + 7); // Tuesday 2 weeks from now
    const exclusionDateStr = exclusionDate.toISOString().split('T')[0];

    const addExclRes = await req('/artisans/me/availability/exclusions', {
      method: 'POST',
      token: artisanToken,
      body: JSON.stringify({ date: exclusionDateStr, reason: 'Personal holiday' }),
    });
    assert(addExclRes.status === 201, 'Artisan can add a date exclusion (day off)');
    const exclusionId = addExclRes.data.data.id;

    // 1.4 Check that public availability reports day off
    const dayOffRes = await req(`/artisans/${artisanId}/availability?date=${exclusionDateStr}`);
    assert(dayOffRes.status === 200, 'Availability on excluded date returns 200');
    assert(dayOffRes.data.data.isDayOff === true, 'Reports isDayOff: true on excluded date');
    assert(dayOffRes.data.data.freeWindows.length === 0, 'No free windows on day off');

    // 1.5 Booking on excluded date is rejected
    const bookOnDayOffRes = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: exclusionDateStr,
        startTime: '09:00',
        endTime: '11:00',
        jobDescription: 'Electrical repair attempt on day off',
        address: 'KG 14 Ave',
        district: 'Gasabo',
      }),
    });
    assert(bookOnDayOffRes.status === 400, 'Booking on artisan excluded date rejected with HTTP 400');

    // Clean up exclusion
    const delExclRes = await req(`/artisans/me/availability/exclusions/${exclusionId}`, {
      method: 'DELETE',
      token: artisanToken,
    });
    assert(delExclRes.status === 200, 'Artisan can remove date exclusion');

    // --- PART 2: BOOKING CREATION & VALIDATION ---
    console.log('\n--- 2. Booking Creation & Business Rules ---');

    // 2.1 Rejection: Booking in the past
    const pastBookRes = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: '2020-01-15',
        startTime: '09:00',
        endTime: '11:00',
        jobDescription: 'Past booking test',
        address: 'KG 14 Ave',
        district: 'Gasabo',
      }),
    });
    assert(pastBookRes.status === 400, 'Booking in the past is rejected with HTTP 400');

    // 2.2 Rejection: Outside weekly working hours (e.g. 02:00 to 04:00 AM)
    const outsideHoursRes = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '02:00',
        endTime: '04:00',
        jobDescription: 'Night repair test',
        address: 'KG 14 Ave',
        district: 'Gasabo',
      }),
    });
    assert(outsideHoursRes.status === 400, 'Booking outside weekly availability rejected with HTTP 400');

    // 2.3 Rejection: Artisan booking themselves
    const selfBookRes = await req('/bookings', {
      method: 'POST',
      token: artisanToken, // Artisan role also blocked by CLIENT-only middleware or self-check
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '09:00',
        endTime: '11:00',
        jobDescription: 'Self booking test',
        address: 'KG 14 Ave',
        district: 'Gasabo',
      }),
    });
    assert(selfBookRes.status === 403 || selfBookRes.status === 400, 'Artisan cannot book themselves (HTTP 403/400)');

    // 2.4 Successful Booking 1 (09:00 to 11:00)
    const book1Res = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '09:00',
        endTime: '11:00',
        jobDescription: 'Complete breaker box wiring and surge protector installation',
        address: 'KG 14 Ave, House 22',
        district: 'Gasabo',
        sector: 'Kimironko',
      }),
    });
    assert(book1Res.status === 201, 'Client creates booking successfully (HTTP 201)');
    const booking1 = book1Res.data.data;
    assert(booking1.status === 'PENDING', 'Booking initial status is PENDING');
    assert(booking1.agreedPrice === 32000 || booking1.agreedPrice === 30000, `Agreed price stored correctly in RWF (got: ${booking1.agreedPrice} RWF)`);
    assert(booking1.bookingNumber.startsWith('UMR-'), 'Generates human-readable bookingNumber');

    // 2.5 Privacy: Phone number hidden in PENDING status
    assert(booking1.artisanProfile.user.phone === null, 'Artisan phone number is masked/hidden in PENDING status');

    // --- PART 3: DOUBLE BOOKING PREVENTION & CONCURRENCY ---
    console.log('\n--- 3. Double Booking Prevention & Overlap Engine ---');

    // 3.1 Overlapping booking attempt 1: Exactly same slot (09:00 - 11:00)
    const overlap1 = await req('/bookings', {
      method: 'POST',
      token: client2Token,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '09:00',
        endTime: '11:00',
        jobDescription: 'Direct duplicate overlap test',
        address: 'KG 10 Ave',
        district: 'Gasabo',
      }),
    });
    assert(overlap1.status === 409, 'Exact duplicate slot rejected with HTTP 409 Conflict');

    // 3.2 Overlapping booking attempt 2: Partial overlap inside (09:30 - 10:30)
    const overlap2 = await req('/bookings', {
      method: 'POST',
      token: client2Token,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '09:30',
        endTime: '10:30',
        jobDescription: 'Partial interior overlap test',
        address: 'KG 10 Ave',
        district: 'Gasabo',
      }),
    });
    assert(overlap2.status === 409, 'Interior partial overlap rejected with HTTP 409 Conflict');

    // 3.3 Overlapping booking attempt 3: Straddle start (08:00 - 10:00)
    const overlap3 = await req('/bookings', {
      method: 'POST',
      token: client2Token,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '08:00',
        endTime: '10:00',
        jobDescription: 'Left straddle overlap test',
        address: 'KG 10 Ave',
        district: 'Gasabo',
      }),
    });
    assert(overlap3.status === 409, 'Start straddle overlap rejected with HTTP 409 Conflict');

    // 3.4 Adjacent non-overlapping slot allowed: (11:00 - 13:00)
    // Booking 1 ends at 11:00; Booking 2 starts at 11:00. This must succeed!
    const adjacentBook = await req('/bookings', {
      method: 'POST',
      token: client2Token,
      body: JSON.stringify({
        artisanProfileId: artisanId,
        scheduledDate: futureDateStr,
        startTime: '11:00',
        endTime: '13:00',
        jobDescription: 'Adjacent booking starting right when previous ends',
        address: 'KG 18 Ave',
        district: 'Gasabo',
      }),
    });
    assert(adjacentBook.status === 201, 'Adjacent non-overlapping slot allowed (HTTP 201)');
    const booking2 = adjacentBook.data.data;

    // 3.5 Concurrent requests test: Only one should succeed
    const concurrentSlotStart = '14:00';
    const concurrentSlotEnd = '16:00';

    const [raceRes1, raceRes2] = await Promise.all([
      req('/bookings', {
        method: 'POST',
        token: clientToken,
        body: JSON.stringify({
          artisanProfileId: artisanId,
          scheduledDate: futureDateStr,
          startTime: concurrentSlotStart,
          endTime: concurrentSlotEnd,
          jobDescription: 'Concurrent slot attempt A',
          address: 'KG 14 Ave',
          district: 'Gasabo',
        }),
      }),
      req('/bookings', {
        method: 'POST',
        token: client2Token,
        body: JSON.stringify({
          artisanProfileId: artisanId,
          scheduledDate: futureDateStr,
          startTime: concurrentSlotStart,
          endTime: concurrentSlotEnd,
          jobDescription: 'Concurrent slot attempt B',
          address: 'KG 14 Ave',
          district: 'Gasabo',
        }),
      }),
    ]);

    const statuses = [raceRes1.status, raceRes2.status];
    const hasOneSuccess = statuses.includes(201);
    const hasOneConflict = statuses.includes(409);
    assert(
      hasOneSuccess && hasOneConflict,
      `Concurrent requests for identical slot: exactly one succeeds (201) and one conflicts (409) [got: ${statuses.join(', ')}]`
    );

    // --- PART 4: STRICT STATUS TRANSITIONS ---
    console.log('\n--- 4. Strict Booking Status Transitions ---');

    // 4.1 Client cannot ACCEPT a booking (only artisan can)
    const clientAcceptRes = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: clientToken,
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    assert(clientAcceptRes.status === 400 || clientAcceptRes.status === 403, 'Client cannot ACCEPT booking (HTTP 400/403)');

    // 4.2 Invalid transition: PENDING directly to COMPLETED rejected
    const invalidDirectComplete = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: artisanToken,
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    assert(invalidDirectComplete.status === 400, 'Invalid transition PENDING -> COMPLETED rejected with HTTP 400');

    // 4.3 Valid transition: Artisan ACCEPTS booking
    const artisanAcceptRes = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: artisanToken,
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    assert(artisanAcceptRes.status === 200, 'Artisan ACCEPTS booking (HTTP 200)');
    assert(artisanAcceptRes.data.data.status === 'ACCEPTED', 'Status updated to ACCEPTED');

    // 4.4 Privacy UNLOCKED: Phone numbers visible after ACCEPTED
    assert(artisanAcceptRes.data.data.client.phone !== null, 'Client phone number revealed after ACCEPTED');
    assert(artisanAcceptRes.data.data.artisanProfile.user.phone !== null, 'Artisan phone number revealed after ACCEPTED');

    // 4.5 Valid transition: Artisan marks IN_PROGRESS
    const startRes = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: artisanToken,
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    assert(startRes.status === 200, 'Artisan marks booking IN_PROGRESS (HTTP 200)');

    // 4.6 Valid transition: Artisan marks COMPLETED
    const completeRes = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: artisanToken,
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    assert(completeRes.status === 200, 'Artisan marks booking COMPLETED (HTTP 200)');

    // 4.7 Terminal status: Cannot transition from COMPLETED to PENDING or CANCELLED
    const completedToCancelled = await req(`/bookings/${booking1.id}/status`, {
      method: 'PATCH',
      token: clientToken,
      body: JSON.stringify({ status: 'CANCELLED' }),
    });
    assert(completedToCancelled.status === 400, 'Transition from COMPLETED to CANCELLED rejected with HTTP 400');

    // 4.8 Cancellation flow: Client cancels booking 2 (which is PENDING)
    const cancelRes = await req(`/bookings/${booking2.id}/status`, {
      method: 'PATCH',
      token: client2Token,
      body: JSON.stringify({ status: 'CANCELLED', reason: 'Schedule changed by client' }),
    });
    assert(cancelRes.status === 200, 'Client can cancel a PENDING booking (HTTP 200)');
    assert(cancelRes.data.data.status === 'CANCELLED', 'Status updated to CANCELLED');

    // --- PART 5: AUTHORIZATION & NOTIFICATIONS ---
    console.log('\n--- 5. Authorization, Privacy & Notifications ---');

    // 5.1 Another client cannot view booking 1
    const unauthView = await req(`/bookings/${booking1.id}`, { token: client2Token });
    assert(unauthView.status === 403, 'Unrelated client cannot view another client booking (HTTP 403)');

    // 5.2 Participant client CAN view booking 1
    const authView = await req(`/bookings/${booking1.id}`, { token: clientToken });
    assert(authView.status === 200, 'Booking participant client can view booking (HTTP 200)');

    // 5.3 Notifications generated for client
    const notifRes = await req('/notifications', { token: clientToken });
    assert(notifRes.status === 200, 'GET /api/notifications returns 200');
    assert(Array.isArray(notifRes.data.data.notifications), 'Notifications array returned');
    assert(notifRes.data.data.notifications.length > 0, 'Notifications created for booking events');

    // 5.4 Mark notification as read
    const firstNotif = notifRes.data.data.notifications[0];
    const readRes = await req(`/notifications/${firstNotif.id}/read`, {
      method: 'PATCH',
      token: clientToken,
    });
    assert(readRes.status === 200, 'Mark notification as read succeeds (HTTP 200)');

    // 5.5 Soft Delete Booking
    const softDelRes = await req(`/bookings/${booking2.id}`, {
      method: 'DELETE',
      token: client2Token,
    });
    assert(softDelRes.status === 200, 'DELETE /api/bookings/:id performs soft delete (HTTP 200)');

    // 5.6 Soft deleted booking is hidden from standard detail query
    const deletedDetail = await req(`/bookings/${booking2.id}`, { token: client2Token });
    assert(deletedDetail.status === 404, 'Soft deleted booking is hidden from subsequent queries (HTTP 404)');

  } catch (err) {
    console.error('Unexpected error in test suite:', err);
    failed++;
  }

  console.log('\n====================================================');
  console.log(` SUMMARY: ${passed}/${passed + failed} PHASE 4 TESTS PASSED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase4Tests();
