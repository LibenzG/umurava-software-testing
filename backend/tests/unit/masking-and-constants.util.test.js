import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import { maskNationalId, sanitizePublicArtisan } from '../../src/utils/masking.js';
import {
  RWANDA_PROVINCES,
  RWANDA_DISTRICTS_BY_PROVINCE,
  ALL_RWANDA_DISTRICTS,
  isValidRwandaDistrict,
} from '../../src/constants/districts.js';
import {
  ROLES,
  VERIFICATION_STATUSES,
  PRICE_TYPES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
  NOTIFICATION_TYPES,
} from '../../src/constants/enums.js';
import { AppError } from '../../src/utils/appError.js';
import { successResponse, errorResponse } from '../../src/utils/response.js';

assertSafeTestEnvironment();

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('UT-006 & UT-007: PII Masking, Rwanda Districts, Enums, AppError & Response Helpers', () => {
  describe('maskNationalId() (utils/masking.js)', () => {
    it('masks valid 16-digit Rwandan National IDs as 4 prefix + 9 asterisks + 3 suffix', () => {
      assert.equal(maskNationalId('1199880012345678'), '1199*********678');
      assert.equal(maskNationalId('  1199880012345678  '), '1199*********678');
    });

    it('returns 16 asterisks when string length is not 16 (boundary 15 and 17)', () => {
      assert.equal(maskNationalId('119988001234567'), '****************');
      assert.equal(maskNationalId('11998800123456789'), '****************');
      assert.equal(maskNationalId('short'), '****************');
    });

    it('returns null for null, undefined, empty string, or non-string input', () => {
      assert.equal(maskNationalId(null), null);
      assert.equal(maskNationalId(undefined), null);
      assert.equal(maskNationalId(''), null);
      assert.equal(maskNationalId(1199880012345678), null);
    });
  });

  describe('sanitizePublicArtisan() (utils/masking.js)', () => {
    it('returns null when artisan input is null or undefined', () => {
      assert.equal(sanitizePublicArtisan(null), null);
      assert.equal(sanitizePublicArtisan(undefined), null);
    });

    it('strips nationalIdNumber, verificationNotes, user.passwordHash, user.phone, and user.deletedAt', () => {
      const rawArtisan = {
        id: 'art-1',
        district: 'Gasabo',
        startingPrice: 15000,
        nationalIdNumber: '1199880012345678',
        verificationNotes: 'Internal admin check ok',
        user: {
          id: 'usr-1',
          fullName: 'Jean-Luc Habimana',
          avatarUrl: '/images/avatars/jean_luc_habimana.jpg',
          passwordHash: '$2a$10$secret',
          phone: '+250788123456',
          deletedAt: null,
          nationalIdNumber: '1199880012345678',
        },
      };

      const safe = sanitizePublicArtisan(rawArtisan);
      assert.equal(safe.id, 'art-1');
      assert.equal(safe.district, 'Gasabo');
      assert.equal('nationalIdNumber' in safe, false);
      assert.equal('verificationNotes' in safe, false);
      assert.equal(safe.user.fullName, 'Jean-Luc Habimana');
      assert.equal('passwordHash' in safe.user, false);
      assert.equal('phone' in safe.user, false);
      assert.equal('deletedAt' in safe.user, false);
      assert.equal('nationalIdNumber' in safe.user, false);
    });

    it('handles artisan object with missing user relation cleanly', () => {
      const safe = sanitizePublicArtisan({
        id: 'art-2',
        nationalIdNumber: '1199880012345678',
        verificationNotes: 'Hidden',
      });
      assert.equal(safe.id, 'art-2');
      assert.equal(safe.user, null);
      assert.equal('nationalIdNumber' in safe, false);
    });
  });

  describe('Rwanda Districts & Provinces (constants/districts.js)', () => {
    it('contains exactly 5 provinces and 30 unique official districts', () => {
      assert.equal(Object.keys(RWANDA_PROVINCES).length, 5);
      assert.equal(Object.keys(RWANDA_DISTRICTS_BY_PROVINCE).length, 5);
      assert.equal(ALL_RWANDA_DISTRICTS.length, 30);
      assert.equal(new Set(ALL_RWANDA_DISTRICTS).size, 30);
    });

    it('validates districts case-insensitively with trimming and rejects invalid/non-string inputs', () => {
      assert.equal(isValidRwandaDistrict('Gasabo'), true);
      assert.equal(isValidRwandaDistrict('  huye  '), true);
      assert.equal(isValidRwandaDistrict('NYAGATARE'), true);
      assert.equal(isValidRwandaDistrict('Nairobi'), false);
      assert.equal(isValidRwandaDistrict(''), false);
      assert.equal(isValidRwandaDistrict(null), false);
      assert.equal(isValidRwandaDistrict(123), false);
    });
  });

  describe('Domain Enums, AppError & Response Helpers (enums.js, appError.js, response.js)', () => {
    it('exports all canonical Umurava domain enum values', () => {
      assert.deepEqual(Object.values(ROLES), ['CLIENT', 'ARTISAN', 'ADMIN']);
      assert.deepEqual(Object.values(VERIFICATION_STATUSES), ['PENDING', 'APPROVED', 'REJECTED']);
      assert.deepEqual(Object.values(PRICE_TYPES), ['HOURLY', 'FIXED']);
      assert.deepEqual(Object.values(BOOKING_STATUSES), [
        'PENDING',
        'ACCEPTED',
        'DECLINED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
      ]);
      assert.deepEqual(Object.values(PAYMENT_STATUSES), [
        'UNPAID',
        'PENDING',
        'PAID',
        'FAILED',
        'REFUNDED',
      ]);
      assert.deepEqual(Object.values(PAYMENT_METHODS), ['MTN_MOMO', 'AIRTEL_MONEY', 'CASH']);
      assert.ok(NOTIFICATION_TYPES.REVIEW_SUBMITTED === 'REVIEW_SUBMITTED');
    });

    it('constructs AppError with statusCode, message, and Error prototype', () => {
      const err = new AppError(409, 'Booking conflict');
      assert.ok(err instanceof Error);
      assert.equal(err.name, 'AppError');
      assert.equal(err.statusCode, 409);
      assert.equal(err.message, 'Booking conflict');
    });

    it('formats successResponse and errorResponse with defaults and explicit payloads', () => {
      const res1 = createMockRes();
      successResponse(res1);
      assert.equal(res1.statusCode, 200);
      assert.deepEqual(res1.body, { success: true, message: 'Success', data: null });

      const res2 = createMockRes();
      successResponse(res2, 201, 'Created', { id: '123' });
      assert.equal(res2.statusCode, 201);
      assert.deepEqual(res2.body, { success: true, message: 'Created', data: { id: '123' } });

      const res3 = createMockRes();
      errorResponse(res3);
      assert.equal(res3.statusCode, 500);
      assert.deepEqual(res3.body, {
        success: false,
        message: 'An error occurred',
        error: undefined,
      });

      const res4 = createMockRes();
      errorResponse(res4, 400, 'Bad input', { field: 'phone' });
      assert.equal(res4.statusCode, 400);
      assert.deepEqual(res4.body, {
        success: false,
        message: 'Bad input',
        error: { field: 'phone' },
      });
    });
  });
});
