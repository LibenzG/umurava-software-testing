import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import {
  RW_PHONE_REGEX,
  normalizeRwandaPhone,
  isValidRwandaPhone,
  getRwandaPhoneCarrier,
  isValidMtnPhone,
  isValidAirtelPhone,
} from '../../src/utils/phone.js';

assertSafeTestEnvironment();

describe('UT-001 & UT-003: Rwandan Phone Normalization & Carrier Detection (utils/phone.js)', () => {
  describe('normalizeRwandaPhone() — Equivalence Partitions & Boundary Values', () => {
    it('normalizes local 10-digit MTN (078, 079) and Airtel (072, 073) numbers to E.164 +2507XXXXXXXX', () => {
      assert.equal(normalizeRwandaPhone('0788123456'), '+250788123456');
      assert.equal(normalizeRwandaPhone('0791234567'), '+250791234567');
      assert.equal(normalizeRwandaPhone('0722345678'), '+250722345678');
      assert.equal(normalizeRwandaPhone('0733456789'), '+250733456789');
    });

    it('accepts international (+250, 250), bare 9-digit (7XXXXXXXX), and formatted punctuation inputs', () => {
      assert.equal(normalizeRwandaPhone('+250788123456'), '+250788123456');
      assert.equal(normalizeRwandaPhone('250791234567'), '+250791234567');
      assert.equal(normalizeRwandaPhone('788123456'), '+250788123456');
      assert.equal(normalizeRwandaPhone('+250 (788) 123-456'), '+250788123456');
      assert.equal(normalizeRwandaPhone('072 234-5678'), '+250722345678');
    });

    it('rejects unsupported Rwandan/foreign prefixes and invalid digit counts (boundary 8 vs 9 vs 10 subscriber digits)', () => {
      assert.equal(normalizeRwandaPhone('0708123456'), null); // invalid 070
      assert.equal(normalizeRwandaPhone('0718123456'), null); // invalid 071
      assert.equal(normalizeRwandaPhone('0758123456'), null); // invalid 075
      assert.equal(normalizeRwandaPhone('0888123456'), null); // invalid 088
      assert.equal(normalizeRwandaPhone('+254788123456'), null); // Kenya country code
      assert.equal(normalizeRwandaPhone('078812345'), null); // 8 subscriber digits (too short)
      assert.equal(normalizeRwandaPhone('07881234567'), null); // 10 subscriber digits (too long)
      assert.equal(normalizeRwandaPhone('078812345A'), null); // non-digit character
    });

    it('returns null safely for null, undefined, empty string, and non-string types', () => {
      assert.equal(normalizeRwandaPhone(null), null);
      assert.equal(normalizeRwandaPhone(undefined), null);
      assert.equal(normalizeRwandaPhone(''), null);
      assert.equal(normalizeRwandaPhone('   '), null);
      assert.equal(normalizeRwandaPhone(788123456), null);
      assert.equal(normalizeRwandaPhone({ phone: '0788123456' }), null);
    });
  });

  describe('isValidRwandaPhone() & RW_PHONE_REGEX', () => {
    it('returns true for valid numbers and false for invalid numbers', () => {
      assert.equal(isValidRwandaPhone('0788000001'), true);
      assert.equal(isValidRwandaPhone('+250731111111'), true);
      assert.equal(isValidRwandaPhone('0751234567'), false);
      assert.equal(isValidRwandaPhone(null), false);
      assert.equal(RW_PHONE_REGEX.test('+250790000000'), true);
      assert.equal(RW_PHONE_REGEX.test('+250740000000'), false);
    });
  });

  describe('getRwandaPhoneCarrier(), isValidMtnPhone(), & isValidAirtelPhone()', () => {
    it('classifies 078 and 079 prefixes as MTN', () => {
      assert.equal(getRwandaPhoneCarrier('0788123456'), 'MTN');
      assert.equal(getRwandaPhoneCarrier('+250799123456'), 'MTN');
      assert.equal(isValidMtnPhone('0788123456'), true);
      assert.equal(isValidMtnPhone('0799123456'), true);
      assert.equal(isValidAirtelPhone('0788123456'), false);
    });

    it('classifies 072 and 073 prefixes as AIRTEL', () => {
      assert.equal(getRwandaPhoneCarrier('0722123456'), 'AIRTEL');
      assert.equal(getRwandaPhoneCarrier('+250733123456'), 'AIRTEL');
      assert.equal(isValidAirtelPhone('0722123456'), true);
      assert.equal(isValidAirtelPhone('0733123456'), true);
      assert.equal(isValidMtnPhone('0722123456'), false);
    });

    it('returns null / false for invalid phone numbers', () => {
      assert.equal(getRwandaPhoneCarrier('0700123456'), null);
      assert.equal(getRwandaPhoneCarrier(null), null);
      assert.equal(isValidMtnPhone('invalid'), false);
      assert.equal(isValidAirtelPhone(''), false);
    });
  });
});
