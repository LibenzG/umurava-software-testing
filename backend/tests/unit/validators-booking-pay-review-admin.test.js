import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import {
  createBookingSchema,
  updateBookingStatusSchema,
  bookingFilterSchema,
  availabilityQuerySchema,
  updateWeeklySlotsSchema,
  createDateExclusionSchema,
} from '../../src/validators/booking.validator.js';
import {
  initiatePaymentSchema,
  confirmCashPaymentSchema,
} from '../../src/validators/payment.validator.js';
import {
  createReviewSchema,
  replyReviewSchema,
  hideReviewSchema,
  getArtisanReviewsQuerySchema,
} from '../../src/validators/review.validator.js';
import {
  sendMessageSchema,
  getMessagesQuerySchema,
} from '../../src/validators/message.validator.js';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../../src/validators/category.validator.js';
import {
  verifyArtisanSchema,
  verifyCertificateSchema,
  updateUserStatusSchema,
  getUsersQuerySchema,
  getArtisansQuerySchema,
} from '../../src/validators/admin.validator.js';

assertSafeTestEnvironment();

const VALID_UUID = '22222222-2222-4222-8222-222222222222';

describe('UT-010 & UT-011: Booking, Payment, Review, Message, Category & Admin Validators', () => {
  describe('Booking & Availability Validators (booking.validator.js)', () => {
    const baseBooking = {
      artisanProfileId: VALID_UUID,
      scheduledDate: '2026-12-20',
      startTime: '09:00',
      endTime: '11:00',
      jobDescription: 'Fix kitchen electrical sockets',
      address: 'KG 11 Ave, Kimironko',
      district: 'Gasabo',
    };

    it('accepts valid booking payloads using either jobDescription/address or serviceDescription/jobAddress', () => {
      assert.equal(createBookingSchema.safeParse(baseBooking).success, true);
      assert.equal(
        createBookingSchema.safeParse({
          artisanProfileId: VALID_UUID,
          scheduledDate: '2026-12-20',
          startTime: '08:00',
          endTime: '09:00',
          serviceDescription: 'Pipe leak repair',
          jobAddress: 'KN 5 Rd',
          district: 'Nyarugenge',
        }).success,
        true
      );
    });

    it('rejects missing description, missing address, startTime >= endTime, bad district, and bad date/time', () => {
      const { jobDescription: _, ...noDesc } = baseBooking;
      assert.equal(createBookingSchema.safeParse(noDesc).success, false);

      const { address: __, ...noAddr } = baseBooking;
      assert.equal(createBookingSchema.safeParse(noAddr).success, false);

      assert.equal(
        createBookingSchema.safeParse({ ...baseBooking, startTime: '11:00', endTime: '11:00' }).success,
        false
      );
      assert.equal(
        createBookingSchema.safeParse({ ...baseBooking, startTime: '12:00', endTime: '11:00' }).success,
        false
      );
      assert.equal(createBookingSchema.safeParse({ ...baseBooking, district: 'Mombasa' }).success, false);
      assert.equal(createBookingSchema.safeParse({ ...baseBooking, scheduledDate: '20-12-2026' }).success, false);
      assert.equal(createBookingSchema.safeParse({ ...baseBooking, startTime: '24:00' }).success, false);
    });

    it('validates updateBookingStatusSchema, bookingFilterSchema, availabilityQuerySchema, weekly slots & date exclusions', () => {
      assert.equal(updateBookingStatusSchema.safeParse({ status: 'ACCEPTED' }).success, true);
      assert.equal(updateBookingStatusSchema.safeParse({ status: 'PENDING' }).success, false);
      assert.equal(
        updateBookingStatusSchema.safeParse({ status: 'CANCELLED', reason: 'x'.repeat(501) }).success,
        false
      );

      const filterDefaults = bookingFilterSchema.parse({});
      assert.equal(filterDefaults.page, 1);
      assert.equal(filterDefaults.limit, 10);
      assert.equal(bookingFilterSchema.safeParse({ limit: 101 }).success, false);

      assert.equal(availabilityQuerySchema.safeParse({ date: '2026-12-20' }).success, true);
      assert.equal(availabilityQuerySchema.safeParse({ date: '2026/12/20' }).success, false);

      assert.equal(
        updateWeeklySlotsSchema.safeParse({
          slots: [{ dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isAvailable: true }],
        }).success,
        true
      );
      assert.equal(updateWeeklySlotsSchema.safeParse({ slots: [] }).success, false);
      assert.equal(
        updateWeeklySlotsSchema.safeParse({
          slots: [{ dayOfWeek: 7, startTime: '08:00', endTime: '17:00' }],
        }).success,
        false
      );
      assert.equal(
        updateWeeklySlotsSchema.safeParse({
          slots: [{ dayOfWeek: 1, startTime: '17:00', endTime: '08:00' }],
        }).success,
        false
      );

      assert.equal(createDateExclusionSchema.safeParse({ date: '2026-12-25', reason: 'Holiday' }).success, true);
      assert.equal(createDateExclusionSchema.safeParse({ date: 'invalid' }).success, false);
    });
  });

  describe('Payment, Review, Message & Category Validators', () => {
    it('validates initiatePaymentSchema and confirmCashPaymentSchema', () => {
      const momo = initiatePaymentSchema.parse({ method: 'MTN_MOMO', phoneNumber: '0788123456' });
      assert.equal(momo.simulateFailure, false);
      assert.equal(initiatePaymentSchema.safeParse({ method: 'AIRTEL_MONEY' }).success, true);
      assert.equal(initiatePaymentSchema.safeParse({ method: 'CASH' }).success, true);
      assert.equal(initiatePaymentSchema.safeParse({ method: 'BITCOIN' }).success, false);

      assert.equal(confirmCashPaymentSchema.safeParse({ notes: 'Received RWF 30,000' }).success, true);
      assert.equal(confirmCashPaymentSchema.safeParse({ notes: 'x'.repeat(256) }).success, false);
    });

    it('enforces createReviewSchema (rating 1..5 int, comment 5..500) and reply/hide/query schemas', () => {
      assert.equal(createReviewSchema.safeParse({ rating: 1, comment: '12345' }).success, true);
      assert.equal(createReviewSchema.safeParse({ rating: 5, comment: 'a'.repeat(500) }).success, true);
      assert.equal(createReviewSchema.safeParse({ rating: 0, comment: 'Valid comment' }).success, false);
      assert.equal(createReviewSchema.safeParse({ rating: 6, comment: 'Valid comment' }).success, false);
      assert.equal(createReviewSchema.safeParse({ rating: 4.5, comment: 'Valid comment' }).success, false);
      assert.equal(createReviewSchema.safeParse({ rating: 4, comment: '1234' }).success, false);
      assert.equal(createReviewSchema.safeParse({ rating: 4, comment: 'a'.repeat(501) }).success, false);

      assert.equal(replyReviewSchema.safeParse({ reply: 'Thx' }).success, true);
      assert.equal(replyReviewSchema.safeParse({ reply: 'No' }).success, false);
      assert.equal(hideReviewSchema.safeParse({ isHidden: true, reason: 'Abusive' }).success, true);
      assert.equal(hideReviewSchema.safeParse({ isHidden: 'yes' }).success, false);
      assert.equal(getArtisanReviewsQuerySchema.parse({}).limit, 10);
      assert.equal(getArtisanReviewsQuerySchema.safeParse({ limit: 51 }).success, false);
    });

    it('enforces sendMessageSchema (1..1000 trimmed) and category slug rules', () => {
      assert.equal(sendMessageSchema.safeParse({ content: 'Hello' }).success, true);
      assert.equal(sendMessageSchema.safeParse({ content: '   ' }).success, false);
      assert.equal(sendMessageSchema.safeParse({ content: 'x'.repeat(1001) }).success, false);
      assert.equal(getMessagesQuerySchema.parse({}).limit, 50);

      assert.equal(createCategorySchema.safeParse({ name: 'Solar Tech', slug: 'solar-tech' }).success, true);
      assert.equal(createCategorySchema.safeParse({ name: 'Solar Tech', slug: 'invalid slug!' }).success, false);
      assert.equal(updateCategorySchema.safeParse({ isActive: false }).success, true);
    });
  });

  describe('Admin Validators (admin.validator.js)', () => {
    it('enforces APPROVED/REJECTED enum and rejectionReason >= 5 chars on verifyArtisanSchema & verifyCertificateSchema', () => {
      assert.equal(verifyArtisanSchema.safeParse({ status: 'APPROVED' }).success, true);
      assert.equal(verifyArtisanSchema.safeParse({ status: 'PENDING' }).success, false);
      assert.equal(
        verifyArtisanSchema.safeParse({ status: 'REJECTED', rejectionReason: '1234' }).success,
        false
      );
      assert.equal(
        verifyArtisanSchema.safeParse({ status: 'REJECTED', rejectionReason: '12345' }).success,
        true
      );

      assert.equal(verifyCertificateSchema.safeParse({ status: 'APPROVED' }).success, true);
      assert.equal(verifyCertificateSchema.safeParse({ status: 'PENDING' }).success, false);
      assert.equal(
        verifyCertificateSchema.safeParse({ status: 'REJECTED', rejectionReason: 'blur' }).success,
        false
      );
      assert.equal(
        verifyCertificateSchema.safeParse({ status: 'REJECTED', rejectionReason: 'Blurry PDF scan' }).success,
        true
      );
    });

    it('validates updateUserStatusSchema, getUsersQuerySchema, and getArtisansQuerySchema', () => {
      assert.equal(updateUserStatusSchema.safeParse({ isActive: false }).success, true);
      assert.equal(updateUserStatusSchema.safeParse({ isActive: 'false' }).success, false);

      assert.equal(getUsersQuerySchema.parse({ role: 'ADMIN', isActive: 'true' }).limit, 20);
      assert.equal(getUsersQuerySchema.safeParse({ role: 'SUPERADMIN' }).success, false);

      assert.equal(getArtisansQuerySchema.parse({ status: 'PENDING' }).page, 1);
      assert.equal(getArtisansQuerySchema.safeParse({ status: 'INVALID' }).success, false);
    });
  });
});
