import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../../src/validators/auth.validator.js';
import {
  artisanFilterSchema,
  updateArtisanProfileSchema,
  certificateUploadSchema,
} from '../../src/validators/artisan.validator.js';

assertSafeTestEnvironment();

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

describe('UT-008 & UT-009: Auth & Artisan Zod Validators (auth.validator.js, artisan.validator.js)', () => {
  describe('registerSchema', () => {
    const validClient = {
      email: 'Aline.Test@Example.RW',
      password: 'Password1!',
      fullName: 'Aline Test',
      phone: '0788123456',
      role: 'CLIENT',
    };

    it('accepts valid CLIENT registration, lowercases email, and normalizes phone to +250', () => {
      const parsed = registerSchema.parse(validClient);
      assert.equal(parsed.email, 'aline.test@example.rw');
      assert.equal(parsed.phone, '+250788123456');
      assert.equal(parsed.role, 'CLIENT');
    });

    it('trims leading/trailing whitespace around email before email format validation (exposes DEF-009)', () => {
      const res = registerSchema.safeParse({
        ...validClient,
        email: '  Aline.Test@Example.RW  ',
      });
      assert.equal(
        res.success,
        true,
        'Expected whitespace-padded email to be trimmed before .email() validation (auth.validator.js:15-16 chains .email() before .trim())'
      );
    });

    it('accepts valid ARTISAN registration with conditional trade fields and 16-digit NID', () => {
      const parsed = registerSchema.parse({
        ...validClient,
        role: 'ARTISAN',
        categoryId: VALID_UUID,
        district: 'Gasabo',
        sector: 'Kimironko',
        startingPrice: 15000,
        yearsOfExperience: 4,
        nationalIdNumber: '1199880012345678',
      });
      assert.equal(parsed.role, 'ARTISAN');
      assert.equal(parsed.priceType, 'HOURLY');
      assert.equal(parsed.startingPrice, 15000);
    });

    it('rejects public ADMIN role registration', () => {
      const res = registerSchema.safeParse({ ...validClient, role: 'ADMIN' });
      assert.equal(res.success, false);
      assert.ok(res.error.issues.some((i) => i.message.includes('CLIENT or ARTISAN')));
    });

    it('enforces password boundary values (7 vs 8 chars, missing digit, missing letter)', () => {
      assert.equal(registerSchema.safeParse({ ...validClient, password: 'Pass12!' }).success, false); // 7 chars
      assert.equal(registerSchema.safeParse({ ...validClient, password: 'Pass123!' }).success, true); // 8 chars
      assert.equal(registerSchema.safeParse({ ...validClient, password: 'Password!' }).success, false); // no digit
      assert.equal(registerSchema.safeParse({ ...validClient, password: '12345678' }).success, false); // no letter
    });

    it('enforces ARTISAN superRefine required categoryId, district, and sector', () => {
      const res = registerSchema.safeParse({
        ...validClient,
        role: 'ARTISAN',
      });
      assert.equal(res.success, false);
      const paths = res.error.issues.map((i) => i.path[0]);
      assert.ok(paths.includes('categoryId'));
      assert.ok(paths.includes('district'));
      assert.ok(paths.includes('sector'));
    });

    it('rejects invalid phone, invalid district, and non-16-digit nationalIdNumber', () => {
      assert.equal(registerSchema.safeParse({ ...validClient, phone: '0701234567' }).success, false);
      assert.equal(registerSchema.safeParse({ ...validClient, district: 'Kampala' }).success, false);
      assert.equal(
        registerSchema.safeParse({ ...validClient, nationalIdNumber: '119988001234567' }).success,
        false
      );
      assert.equal(
        registerSchema.safeParse({ ...validClient, nationalIdNumber: '11998800123456789' }).success,
        false
      );
      assert.equal(registerSchema.safeParse({ ...validClient, nationalIdNumber: '' }).success, true);
    });
  });

  describe('loginSchema, updateProfileSchema, & changePasswordSchema', () => {
    it('validates loginSchema non-empty credentials', () => {
      assert.equal(loginSchema.safeParse({ email: 'a@b.rw', password: 'x' }).success, true);
      assert.equal(loginSchema.safeParse({ email: '   ', password: 'x' }).success, false);
      assert.equal(loginSchema.safeParse({ email: 'a@b.rw', password: '' }).success, false);
    });

    it('validates updateProfileSchema optional transforms and rejects invalid phone/district/URL', () => {
      const ok = updateProfileSchema.parse({
        fullName: 'Updated Name',
        phone: '0791234567',
        district: 'Huye',
        avatarUrl: '',
      });
      assert.equal(ok.phone, '+250791234567');

      const noPhone = updateProfileSchema.parse({ fullName: 'No Phone Update' });
      assert.equal(noPhone.phone, undefined);

      assert.equal(updateProfileSchema.safeParse({ phone: '0888123456' }).success, false);
      assert.equal(updateProfileSchema.safeParse({ district: 'InvalidCity' }).success, false);
      assert.equal(updateProfileSchema.safeParse({ avatarUrl: 'not-a-url' }).success, false);
    });

    it('validates changePasswordSchema complexity rules', () => {
      assert.equal(
        changePasswordSchema.safeParse({ currentPassword: 'Old1!', newPassword: 'NewPass1' }).success,
        true
      );
      assert.equal(
        changePasswordSchema.safeParse({ currentPassword: '', newPassword: 'NewPass1' }).success,
        false
      );
      assert.equal(
        changePasswordSchema.safeParse({ currentPassword: 'Old1!', newPassword: 'short1' }).success,
        false
      );
      assert.equal(
        changePasswordSchema.safeParse({ currentPassword: 'Old1!', newPassword: 'OnlyLetters' }).success,
        false
      );
    });
  });

  describe('artisanFilterSchema, updateArtisanProfileSchema, & certificateUploadSchema', () => {
    it('applies defaults and enforces minRating (0..5), limit (1..50), and district in artisanFilterSchema', () => {
      const defaults = artisanFilterSchema.parse({});
      assert.equal(defaults.sortBy, 'rating');
      assert.equal(defaults.page, 1);
      assert.equal(defaults.limit, 10);

      assert.equal(artisanFilterSchema.safeParse({ minRating: 0, limit: 1 }).success, true);
      assert.equal(artisanFilterSchema.safeParse({ minRating: 5, limit: 50, district: 'Gasabo' }).success, true);
      assert.equal(artisanFilterSchema.safeParse({ minRating: -0.1 }).success, false);
      assert.equal(artisanFilterSchema.safeParse({ minRating: 5.1 }).success, false);
      assert.equal(artisanFilterSchema.safeParse({ limit: 0 }).success, false);
      assert.equal(artisanFilterSchema.safeParse({ limit: 51 }).success, false);
      assert.equal(artisanFilterSchema.safeParse({ district: 'Nairobi' }).success, false);
      assert.equal(artisanFilterSchema.safeParse({ sortBy: 'unknown' }).success, false);
    });

    it('validates updateArtisanProfileSchema bounds (yearsOfExperience 0..50, district, NID)', () => {
      assert.equal(
        updateArtisanProfileSchema.safeParse({
          yearsOfExperience: 0,
          district: 'Kicukiro',
          startingPrice: 10000,
          nationalIdNumber: '1199880012345678',
        }).success,
        true
      );
      assert.equal(updateArtisanProfileSchema.safeParse({ yearsOfExperience: 50 }).success, true);
      assert.equal(updateArtisanProfileSchema.safeParse({ yearsOfExperience: 51 }).success, false);
      assert.equal(updateArtisanProfileSchema.safeParse({ yearsOfExperience: -1 }).success, false);
      assert.equal(updateArtisanProfileSchema.safeParse({ district: 'Fake' }).success, false);
      assert.equal(updateArtisanProfileSchema.safeParse({ nationalIdNumber: '1234' }).success, false);
    });

    it('validates certificateUploadSchema title and issueYear boundaries (1970..currentYear)', () => {
      const currentYear = new Date().getFullYear();
      assert.equal(
        certificateUploadSchema.safeParse({ title: 'RTB Level 4', issueYear: 1970 }).success,
        true
      );
      assert.equal(
        certificateUploadSchema.safeParse({ title: 'RTB Level 4', issueYear: currentYear }).success,
        true
      );
      assert.equal(
        certificateUploadSchema.safeParse({ title: 'A', issueYear: 2024 }).success,
        false
      );
      assert.equal(
        certificateUploadSchema.safeParse({ title: 'RTB Level 4', issueYear: 1969 }).success,
        false
      );
      assert.equal(
        certificateUploadSchema.safeParse({ title: 'RTB Level 4', issueYear: currentYear + 1 }).success,
        false
      );
    });
  });
});
