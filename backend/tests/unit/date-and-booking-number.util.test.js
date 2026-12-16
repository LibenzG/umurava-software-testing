import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import {
  RWANDA_TIMEZONE,
  formatToKigaliTime,
  isValidTimeFormat,
  compareTimeStrings,
  timesOverlap,
} from '../../src/utils/date.js';
import { generateBookingNumber } from '../../src/utils/bookingNumber.js';

assertSafeTestEnvironment();

describe('UT-002 & UT-005: Date/Time Overlap & Booking Number Utilities (date.js, bookingNumber.js)', () => {
  describe('formatToKigaliTime() & RWANDA_TIMEZONE', () => {
    it('uses Africa/Kigali timezone and returns empty string for null/undefined/empty input', () => {
      assert.equal(RWANDA_TIMEZONE, 'Africa/Kigali');
      assert.equal(formatToKigaliTime(null), '');
      assert.equal(formatToKigaliTime(undefined), '');
      assert.equal(formatToKigaliTime(''), '');
    });

    it('formats ISO string and Date objects into UTC+2 Kigali time and honors custom Intl options', () => {
      // 10:00 UTC -> 12:00 CAT (Africa/Kigali, UTC+2)
      const formattedFromIso = formatToKigaliTime('2026-12-16T10:00:00.000Z');
      assert.match(formattedFromIso, /12:00/);
      assert.match(formattedFromIso, /2026/);

      const formattedFromDate = formatToKigaliTime(new Date('2026-12-16T14:30:00.000Z'));
      assert.match(formattedFromDate, /16:30/);

      const dateOnly = formatToKigaliTime('2026-12-16T10:00:00.000Z', {
        hour: undefined,
        minute: undefined,
      });
      assert.match(dateOnly, /2026/);
    });
  });

  describe('isValidTimeFormat() — Boundary Value Analysis', () => {
    it('accepts valid 24-hour HH:mm boundaries (00:00, 08:30, 19:59, 23:59)', () => {
      assert.equal(isValidTimeFormat('00:00'), true);
      assert.equal(isValidTimeFormat('08:30'), true);
      assert.equal(isValidTimeFormat('19:59'), true);
      assert.equal(isValidTimeFormat('23:59'), true);
    });

    it('rejects out-of-range and malformed time strings (24:00, 12:60, 8:00, empty)', () => {
      assert.equal(isValidTimeFormat('24:00'), false);
      assert.equal(isValidTimeFormat('12:60'), false);
      assert.equal(isValidTimeFormat('8:00'), false);
      assert.equal(isValidTimeFormat('08:0'), false);
      assert.equal(isValidTimeFormat('25:15'), false);
      assert.equal(isValidTimeFormat(''), false);
    });
  });

  describe('compareTimeStrings() & timesOverlap() (UT-002)', () => {
    it('compares HH:mm strings lexicographically', () => {
      assert.ok(compareTimeStrings('08:00', '09:00') < 0);
      assert.equal(compareTimeStrings('10:30', '10:30'), 0);
      assert.ok(compareTimeStrings('17:00', '16:59') > 0);
    });

    it('detects all overlapping interval topologies (partial, interior, engulfing, identical)', () => {
      assert.equal(timesOverlap('08:00', '11:00', '10:00', '12:00'), true); // right overlap
      assert.equal(timesOverlap('10:00', '12:00', '08:00', '11:00'), true); // left overlap
      assert.equal(timesOverlap('09:00', '11:00', '08:00', '12:00'), true); // contained inside
      assert.equal(timesOverlap('08:00', '12:00', '09:00', '11:00'), true); // engulfs
      assert.equal(timesOverlap('09:00', '10:00', '09:00', '10:00'), true); // exact match
      assert.equal(timesOverlap('09:00', '10:01', '10:00', '11:00'), true); // 1-minute overlap
    });

    it('allows adjacent touching and strictly disjoint intervals', () => {
      assert.equal(timesOverlap('08:00', '10:00', '10:00', '12:00'), false); // adjacent right
      assert.equal(timesOverlap('10:00', '12:00', '08:00', '10:00'), false); // adjacent left
      assert.equal(timesOverlap('08:00', '09:00', '11:00', '12:00'), false); // disjoint before
      assert.equal(timesOverlap('14:00', '15:00', '08:00', '09:00'), false); // disjoint after
    });
  });

  describe('generateBookingNumber()', () => {
    it('generates uppercase UMR-YYYY-... identifiers containing the current year', () => {
      const currentYear = new Date().getFullYear();
      const n1 = generateBookingNumber();
      const n2 = generateBookingNumber();
      const pattern = new RegExp(`^UMR-${currentYear}-[A-Z0-9]{4,8}$`);
      assert.match(n1, pattern);
      assert.match(n2, pattern);
      assert.notEqual(n1, n2);
    });
  });
});
