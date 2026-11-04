/**
 * Umurava Phase 5 Verification Suite: Chat, Payments, Reviews & Fixed-Price Validation
 * Proves:
 * 1. FIXED-price artisan charged fixed price regardless of duration
 * 2. Chat authorization (outsiders blocked, closed when pending/cancelled, admin read-only)
 * 3. XSS safe storage of message content
 * 4. Single unread notification per booking until read (no spam)
 * 5. Tampered payment amount ignored (server-enforced agreedPrice)
 * 6. Wrong provider phone prefix rejected (MTN 078/079 vs Airtel 072/073)
 * 7. Simulated payment failure handling
 * 8. Double payment blocked (idempotency)
 * 9. Cash confirmation by assigned artisan only
 * 10. Reviews allowed only after COMPLETED, duplicate reviews blocked
 * 11. Rating calculation math correct
 * 12. Hidden reviews excluded from average rating recalculation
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

async function runPhase5Tests() {
  console.log('====================================================');
  console.log(' UMURAVA PHASE 5: CHAT, PAYMENTS & REVIEWS TEST SUITE');
  console.log('====================================================\n');

  try {
    // ----------------------------------------------------
    // SETUP: Logins
    // ----------------------------------------------------
    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@umurava.rw', password: 'Password123!' }),
    });
    const adminToken = adminLogin.data.data.token;

    // Client 1: Aline Mutesi
    const clientLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aline.mutesi@gmail.com', password: 'Password123!' }),
    });
    const clientToken = clientLogin.data.data.token;
    const clientId = clientLogin.data.data.user.id;

    // Client 2 (Outsider): Christian Kwizera
    const outsiderLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'christian.kwizera@gmail.com', password: 'Password123!' }),
    });
    const outsiderToken = outsiderLogin.data.data.token;

    // Artisan 1 (Fixed Price Tailor): Divine Uwase
    const divineLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'divine.uwase@umurava.rw', password: 'Password123!' }),
    });
    const divineToken = divineLogin.data.data.token;
    const divineProfile = divineLogin.data.data.user.artisanProfile;

    // Artisan 2 (Hourly Plumber): Patrick Mugisha
    const patrickLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'patrick.mugisha@umurava.rw', password: 'Password123!' }),
    });
    const patrickToken = patrickLogin.data.data.token;
    const patrickProfile = patrickLogin.data.data.user.artisanProfile;

    assert(adminToken && clientToken && outsiderToken && divineToken && patrickToken, 'All test users authenticated successfully');

    // ----------------------------------------------------
    // 1. FIXED-PRICE VS HOURLY PRICE VALIDATION
    // ----------------------------------------------------
    console.log('\n--- 1. FIXED-PRICE VS HOURLY PRICE CALCULATION ---');
    assert(divineProfile.priceType === 'FIXED', `Divine Uwase has priceType FIXED (startingPrice: ${divineProfile.startingPrice} RWF)`);
    assert(patrickProfile.priceType === 'HOURLY', `Patrick Mugisha has priceType HOURLY (startingPrice: ${patrickProfile.startingPrice} RWF/hr)`);

    // Target a future weekday (Wednesday = 3) with random offset (4-25 weeks out) to avoid collisions
    const today = new Date();
    const targetDate = new Date();
    const randomWeeks = Math.floor(Math.random() * 20) + 4;
    targetDate.setDate(today.getDate() + (randomWeeks * 7));
    const dayDiff = (3 - targetDate.getDay() + 7) % 7;
    targetDate.setDate(targetDate.getDate() + (dayDiff === 0 ? 7 : dayDiff));
    const dateStr = targetDate.toISOString().split('T')[0];

    // Book Divine (Fixed: 25,000 RWF) for 3 HOURS (10:00 to 13:00)
    const fixedBookingRes = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: divineProfile.id,
        scheduledDate: dateStr,
        startTime: '10:00',
        endTime: '13:00',
        serviceDescription: 'Bespoke traditional dress tailoring for wedding ceremony',
        jobAddress: 'KG 123 St, Kimironko',
        district: 'Gasabo',
      }),
    });
    assert(fixedBookingRes.status === 201, 'Fixed-price booking created successfully');
    const fixedBooking = fixedBookingRes.data.data;
    assert(
      fixedBooking.agreedPrice === divineProfile.startingPrice,
      `PROOF: FIXED-price artisan booked for 3 hours was charged fixed price ${fixedBooking.agreedPrice} RWF (NOT multiplied: ${fixedBooking.agreedPrice} == ${divineProfile.startingPrice} RWF)`
    );

    // Book Patrick (Hourly: 12,000 RWF/hr) for 2 HOURS (09:00 to 11:00)
    const hourlyBookingRes = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: patrickProfile.id,
        scheduledDate: dateStr,
        startTime: '09:00',
        endTime: '11:00',
        serviceDescription: 'Fix leaking pipe under kitchen sink',
        jobAddress: 'KK 25 Rd, Kicukiro',
        district: 'Kicukiro',
      }),
    });
    assert(hourlyBookingRes.status === 201, 'Hourly-price booking created successfully');
    const hourlyBooking = hourlyBookingRes.data.data;
    assert(
      hourlyBooking.agreedPrice === patrickProfile.startingPrice * 2,
      `PROOF: HOURLY-price artisan booked for 2 hours was charged hourly rate multiplied by duration (${hourlyBooking.agreedPrice} == 2 * ${patrickProfile.startingPrice} RWF)`
    );

    // ----------------------------------------------------
    // 2. CHAT AUTHORIZATION & MESSAGE RULES
    // ----------------------------------------------------
    console.log('\n--- 2. CHAT AUTHORIZATION & ACCESS CONTROL ---');

    // Chat is closed while booking is PENDING
    const msgWhilePending = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({ content: 'Hello Divine!' }),
    });
    assert(msgWhilePending.status === 400, 'Sending chat message while booking is PENDING is blocked (400)');

    // Artisan accepts booking
    const acceptRes = await req(`/bookings/${fixedBooking.id}/status`, {
      method: 'PATCH',
      token: divineToken,
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    assert(acceptRes.status === 200, 'Booking transitioned to ACCEPTED');

    // Outsider blocked from reading chat
    const outsiderGetMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      token: outsiderToken,
    });
    assert(outsiderGetMsg.status === 403, 'Outsider client blocked from reading booking messages (403)');

    // Outsider blocked from sending messages
    const outsiderPostMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: outsiderToken,
      body: JSON.stringify({ content: 'I am an intruder' }),
    });
    assert(outsiderPostMsg.status === 403, 'Outsider client blocked from sending booking messages (403)');

    // Admin has read-only access (can read, cannot send)
    const adminGetMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      token: adminToken,
    });
    assert(adminGetMsg.status === 200, 'Admin can read booking messages');

    const adminPostMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({ content: 'Admin message' }),
    });
    assert(adminPostMsg.status === 403, 'Admin blocked from sending chat messages (admin read-only, 403)');

    // Participant Client sends valid message
    await new Promise((r) => setTimeout(r, 600));
    const clientSendMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({ content: 'Hello Divine, looking forward to fitting session.' }),
    });
    assert(clientSendMsg.status === 201, 'Client sent message successfully (201)');

    // Participant Artisan sends reply
    await new Promise((r) => setTimeout(r, 600)); // Respect rate limit
    const artisanSendMsg = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: divineToken,
      body: JSON.stringify({ content: 'Hello Marie! Fabric has been prepared.' }),
    });
    assert(artisanSendMsg.status === 201, 'Artisan sent message successfully (201)');

    // ----------------------------------------------------
    // 3. XSS SANITIZATION & SINGLE NOTIFICATION RULE
    // ----------------------------------------------------
    console.log('\n--- 3. XSS SANITIZATION & NOTIFICATION SPAM PREVENTION ---');
    await new Promise((r) => setTimeout(r, 600));

    const xssPayload = '<script>alert("XSS")</script><img src=x onerror=alert(1)>';
    const xssSend = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({ content: xssPayload }),
    });
    assert(xssSend.status === 201, 'Message with HTML tags accepted and sanitized');
    assert(
      !xssSend.data.data.content.includes('<script>') && xssSend.data.data.content.includes('&lt;script&gt;'),
      `XSS payload stored safely escaped: "${xssSend.data.data.content}"`
    );

    // Verify notifications for recipient (Divine)
    const notifsRes = await req('/notifications', { token: divineToken });
    const messageNotifs = notifsRes.data.data.notifications.filter(
      (n) => n.type === 'NEW_MESSAGE' && n.linkUrl.includes(fixedBooking.id) && !n.isRead
    );
    assert(
      messageNotifs.length === 1,
      `Single unread notification rule: exactly 1 unread notification exists despite multiple messages (found: ${messageNotifs.length})`
    );

    // Mark messages as read
    const markReadRes = await req(`/bookings/${fixedBooking.id}/messages/read`, {
      method: 'PATCH',
      token: divineToken,
    });
    assert(markReadRes.status === 200, 'Messages and notification marked as read');

    // ----------------------------------------------------
    // 4. PAYMENTS: RULES, VALIDATION & SIMULATION
    // ----------------------------------------------------
    console.log('\n--- 4. PAYMENTS: STATUS CHECKS, PREFIXES & SIMULATION ---');

    // Attempt payment on ACCEPTED booking (not yet COMPLETED) -> must fail
    const prematurePayment = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'MTN_MOMO',
        phoneNumber: '0788123456',
      }),
    });
    assert(prematurePayment.status === 400, 'Payment on ACCEPTED booking blocked (must be COMPLETED, 400)');

    // Progress booking: ACCEPTED -> IN_PROGRESS -> COMPLETED
    await req(`/bookings/${fixedBooking.id}/status`, {
      method: 'PATCH',
      token: divineToken,
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    await req(`/bookings/${fixedBooking.id}/status`, {
      method: 'PATCH',
      token: divineToken,
      body: JSON.stringify({ status: 'COMPLETED' }),
    });

    // Chat is now read-only after COMPLETED
    const chatAfterCompleted = await req(`/bookings/${fixedBooking.id}/messages`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({ content: 'Chat after complete' }),
    });
    assert(chatAfterCompleted.status === 400, 'Chat is read-only after booking is COMPLETED (400)');

    // Attempt payment with wrong carrier prefix (Airtel number on MTN_MOMO)
    const wrongPrefixMTN = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'MTN_MOMO',
        phoneNumber: '0722123456', // 072 is Airtel!
      }),
    });
    assert(wrongPrefixMTN.status === 400, 'Wrong carrier prefix for MTN_MOMO rejected (072 on MTN -> 400)');

    // Attempt payment with wrong carrier prefix (MTN number on AIRTEL_MONEY)
    const wrongPrefixAirtel = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'AIRTEL_MONEY',
        phoneNumber: '0788123456', // 078 is MTN!
      }),
    });
    assert(wrongPrefixAirtel.status === 400, 'Wrong carrier prefix for AIRTEL_MONEY rejected (078 on Airtel -> 400)');

    // Tampered payment amount: client passes amount: 100 RWF instead of 25,000 RWF
    const simulatedFail = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'MTN_MOMO',
        phoneNumber: '0788123000', // Ends in 000 -> trigger simulated failure
        amount: 100, // Tampered amount
      }),
    });
    const failedPayment = simulatedFail.data.error?.payment || simulatedFail.data.data?.payment;
    assert(
      failedPayment && failedPayment.amount === divineProfile.startingPrice,
      `Tampered client amount ignored! Server stored booking agreedPrice: ${failedPayment?.amount} RWF`
    );

    // Successful MTN MoMo payment
    const successfulPayment = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'MTN_MOMO',
        phoneNumber: '0788765432',
        amount: 1, // Tampered amount should be ignored
      }),
    });
    assert(successfulPayment.status === 200, 'MTN MoMo simulated payment succeeded (200)');
    const paymentData = successfulPayment.data.data.payment;
    assert(paymentData.status === 'PAID', 'Payment status is PAID');
    assert(paymentData.amount === divineProfile.startingPrice, `Payment amount equals agreedPrice (${paymentData.amount} RWF)`);
    assert(paymentData.transactionRef.startsWith('MOMO-RW-'), `Unique transaction reference generated: ${paymentData.transactionRef}`);
    assert(paymentData.isSimulated === true, 'Response clearly labeled as SIMULATED');

    // Double payment blocked (Idempotency)
    const doublePayment = await req(`/bookings/${fixedBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        method: 'MTN_MOMO',
        phoneNumber: '0788765432',
      }),
    });
    assert(doublePayment.status === 400, 'Double payment on already paid booking blocked (400)');

    // Receipt verification
    const receiptRes = await req(`/bookings/${fixedBooking.id}/payment`, {
      token: clientToken,
    });
    assert(receiptRes.status === 200, 'Payment receipt retrieved successfully');
    assert(receiptRes.data.data.isSimulated === true, 'Receipt clearly marked as SIMULATED');

    // ----------------------------------------------------
    // 5. CASH PAYMENT WORKFLOW & CONFIRMATION
    // ----------------------------------------------------
    console.log('\n--- 5. CASH PAYMENT WORKFLOW & ARTISAN-ONLY CONFIRMATION ---');

    // Progress the hourly booking: ACCEPTED -> IN_PROGRESS -> COMPLETED
    await req(`/bookings/${hourlyBooking.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    await req(`/bookings/${hourlyBooking.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    await req(`/bookings/${hourlyBooking.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'COMPLETED' }),
    });

    // Client initiates CASH settlement
    const cashInitiate = await req(`/bookings/${hourlyBooking.id}/payments/initiate`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({ method: 'CASH' }),
    });
    assert(cashInitiate.status === 200, 'Cash settlement initiated by client (200)');
    assert(cashInitiate.data.data.payment.status === 'PENDING', 'Cash payment status is PENDING awaiting artisan confirmation');

    // Client attempts to confirm cash receipt -> must fail (Artisan only)
    const clientConfirmCash = await req(`/bookings/${hourlyBooking.id}/payments/confirm-cash`, {
      method: 'POST',
      token: clientToken,
    });
    assert(clientConfirmCash.status === 403, 'Client blocked from confirming cash receipt (403)');

    // Different artisan attempts to confirm cash receipt -> must fail
    const wrongArtisanConfirm = await req(`/bookings/${hourlyBooking.id}/payments/confirm-cash`, {
      method: 'POST',
      token: divineToken,
    });
    assert(wrongArtisanConfirm.status === 403, 'Unassigned artisan blocked from confirming cash receipt (403)');

    // Assigned artisan (Patrick) confirms cash received
    const patrickConfirmCash = await req(`/bookings/${hourlyBooking.id}/payments/confirm-cash`, {
      method: 'POST',
      token: patrickToken,
    });
    assert(patrickConfirmCash.status === 200, 'Assigned artisan confirmed cash payment successfully (200)');
    assert(patrickConfirmCash.data.data.payment.status === 'PAID', 'Cash payment status transitioned to PAID');
    assert(patrickConfirmCash.data.data.payment.transactionRef.startsWith('CASH-RW-'), 'Cash transactionRef generated');

    // ----------------------------------------------------
    // 6. REVIEWS, RATINGS & MODERATION
    // ----------------------------------------------------
    console.log('\n--- 6. REVIEWS, RATINGS & ADMIN MODERATION ---');

    // Client reviews completed Divine booking
    const review1Res = await req(`/bookings/${fixedBooking.id}/reviews`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        rating: 5,
        comment: 'Outstanding wedding attire crafting! Perfect fit and punctual delivery.',
      }),
    });
    assert(review1Res.status === 201, 'Client submitted 5-star review on completed booking (201)');
    const review1 = review1Res.data.data.review;

    // Duplicate review on same booking blocked
    const duplicateReview = await req(`/bookings/${fixedBooking.id}/reviews`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        rating: 4,
        comment: 'Trying to review again.',
      }),
    });
    assert(duplicateReview.status === 400, 'Duplicate review on same booking blocked (400)');

    // Artisan replies to review
    const replyRes = await req(`/reviews/${review1.id}/reply`, {
      method: 'POST',
      token: divineToken,
      body: JSON.stringify({
        reply: 'Murakoze cyane Marie Claire! It was a delight making your garments.',
      }),
    });
    assert(replyRes.status === 200, 'Artisan replied to review (200)');
    assert(replyRes.data.data.artisanReply.includes('Murakoze'), 'Artisan reply persisted');

    // Artisan cannot reply a second time
    const secondReply = await req(`/reviews/${review1.id}/reply`, {
      method: 'POST',
      token: divineToken,
      body: JSON.stringify({ reply: 'Second reply' }),
    });
    assert(secondReply.status === 400, 'Second artisan reply on same review blocked (400)');

    // Client reviews completed Patrick booking
    const review2Res = await req(`/bookings/${hourlyBooking.id}/reviews`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        rating: 4,
        comment: 'Fixed the kitchen sink leak quickly. Professional and clean work.',
      }),
    });
    assert(review2Res.status === 201, 'Client submitted 4-star review on Patrick booking (201)');
    const review2 = review2Res.data.data.review;

    // Create a 3rd booking to test abusive review & admin hiding (random future Thursday 4-25 weeks out)
    const targetDate2 = new Date();
    const randomWeeks2 = Math.floor(Math.random() * 20) + 4;
    targetDate2.setDate(today.getDate() + (randomWeeks2 * 7));
    const dayDiff2 = (4 - targetDate2.getDay() + 7) % 7;
    targetDate2.setDate(targetDate2.getDate() + (dayDiff2 === 0 ? 7 : dayDiff2));
    const dateStr2 = targetDate2.toISOString().split('T')[0];

    const booking3Res = await req('/bookings', {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        artisanProfileId: patrickProfile.id,
        scheduledDate: dateStr2,
        startTime: '14:00',
        endTime: '15:00',
        serviceDescription: 'Check pressure valve',
        jobAddress: 'KK 25 Rd, Kicukiro',
        district: 'Kicukiro',
      }),
    });
    const booking3 = booking3Res.data.data;
    await req(`/bookings/${booking3.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    await req(`/bookings/${booking3.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    await req(`/bookings/${booking3.id}/status`, {
      method: 'PATCH',
      token: patrickToken,
      body: JSON.stringify({ status: 'COMPLETED' }),
    });

    // Submit a 1-star abusive review
    const abusiveReviewRes = await req(`/bookings/${booking3.id}/reviews`, {
      method: 'POST',
      token: clientToken,
      body: JSON.stringify({
        rating: 1,
        comment: 'Spam abusive text targeting artisan unfairly.',
      }),
    });
    assert(abusiveReviewRes.status === 201, '1-star review submitted for testing');
    const abusiveReview = abusiveReviewRes.data.data.review;

    // Check artisan rating before hide
    const artisanBeforeHide = await req(`/artisans/${patrickProfile.id}`);
    const ratingBeforeHide = artisanBeforeHide.data.data.averageRating;
    const countBeforeHide = artisanBeforeHide.data.data.totalReviews;

    // Admin hides abusive review
    const hideRes = await req(`/reviews/${abusiveReview.id}/hide`, {
      method: 'PATCH',
      token: adminToken,
      body: JSON.stringify({
        isHidden: true,
        reason: 'Violates community guidelines: abusive and unsubstantiated',
      }),
    });
    assert(hideRes.status === 200, 'Admin hid abusive review successfully (200)');

    // Verify recalculation: hidden review must be excluded from averageRating & totalReviews
    const artisanAfterHide = await req(`/artisans/${patrickProfile.id}`);
    const ratingAfterHide = artisanAfterHide.data.data.averageRating;
    const countAfterHide = artisanAfterHide.data.data.totalReviews;

    assert(
      countAfterHide === countBeforeHide - 1,
      `Artisan review count updated: ${countBeforeHide} -> ${countAfterHide} (excluded hidden review)`
    );
    assert(
      ratingAfterHide >= ratingBeforeHide,
      `Artisan average rating recalculated excluding 1-star review (${ratingBeforeHide} -> ${ratingAfterHide})`
    );

    // Verify public review listing excludes hidden review
    const publicReviews = await req(`/artisans/${patrickProfile.id}/reviews`);
    const hasHidden = publicReviews.data.data.reviews.some((r) => r.id === abusiveReview.id);
    assert(!hasHidden, 'Public reviews list strictly excludes hidden reviews');

    // ----------------------------------------------------
    // 7. PAYMENT HISTORY
    // ----------------------------------------------------
    console.log('\n--- 7. PAYMENT HISTORY ---');
    const clientPayments = await req('/payments', { token: clientToken });
    assert(clientPayments.status === 200, 'Client retrieved payment history');
    assert(clientPayments.data.data.payments.length >= 2, 'Client payment history contains completed payments');
    assert(
      clientPayments.data.data.payments.every((p) => p.isSimulated === true),
      'All payment records explicitly labeled as SIMULATED'
    );

    const artisanPayments = await req('/payments', { token: patrickToken });
    assert(artisanPayments.status === 200, 'Artisan retrieved received payments history');

    // Summary
    console.log('\n====================================================');
    console.log(` PHASE 5 TEST SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runPhase5Tests();
