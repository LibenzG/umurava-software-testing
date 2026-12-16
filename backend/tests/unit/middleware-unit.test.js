import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';
import { authorize } from '../../src/middleware/role.middleware.js';
import { validateRequest } from '../../src/middleware/validate.middleware.js';
import { notFoundHandler, errorHandler } from '../../src/middleware/error.middleware.js';
import { AppError } from '../../src/utils/appError.js';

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

describe('UT-012: Pure Middleware Units (role, validate, error — zero Prisma/DB initialization)', () => {
  describe('authorize() (middleware/role.middleware.js)', () => {
    it('returns 401 when req.user is missing', () => {
      const mw = authorize('ADMIN');
      const res = createMockRes();
      let nextCalled = false;
      mw({}, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.success, false);
    });

    it('returns 403 when req.user.role is not in allowedRoles', () => {
      const mw = authorize('ADMIN', 'ARTISAN');
      const res = createMockRes();
      let nextCalled = false;
      mw({ user: { id: 'u1', role: 'CLIENT' } }, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
      assert.match(res.body.message, /ADMIN, ARTISAN/);
    });

    it('calls next() when req.user.role is authorized', () => {
      const mw = authorize('CLIENT', 'ADMIN');
      const res = createMockRes();
      let nextCalled = false;
      mw({ user: { id: 'u2', role: 'CLIENT' } }, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);
      assert.equal(res.body, null);
    });
  });

  describe('validateRequest() (middleware/validate.middleware.js)', () => {
    const sampleSchema = z.object({
      name: z.string().trim().min(2),
    });

    it('replaces req[source] with parsed data and calls next() on valid input', async () => {
      const mw = validateRequest(sampleSchema, 'body');
      const req = { body: { name: '  Umurava  ' } };
      let forwardedErr = 'NOT_CALLED';
      await mw(req, {}, (err) => {
        forwardedErr = err;
      });
      assert.equal(forwardedErr, undefined);
      assert.equal(req.body.name, 'Umurava');
    });

    it('forwards ZodError to next(err) on invalid query/body input', async () => {
      const mw = validateRequest(sampleSchema, 'query');
      const req = { query: { name: 'A' } };
      let forwardedErr = null;
      await mw(req, {}, (err) => {
        forwardedErr = err;
      });
      assert.ok(forwardedErr instanceof z.ZodError);
    });
  });

  describe('notFoundHandler() & errorHandler() (middleware/error.middleware.js)', () => {
    it('notFoundHandler returns HTTP 404 with req.originalUrl', () => {
      const res = createMockRes();
      notFoundHandler({ originalUrl: '/api/does-not-exist' }, res, () => {});
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /\/api\/does-not-exist/);
    });

    it('errorHandler maps ZodError to HTTP 400 with field-level errors array', () => {
      const schema = z.object({ email: z.string().email() });
      const parsed = schema.safeParse({ email: 'bad-email' });
      const res = createMockRes();
      errorHandler(parsed.error, { method: 'POST', url: '/api/auth/register' }, res, () => {});
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Validation failed');
      assert.equal(res.body.errors[0].field, 'email');
    });

    it('errorHandler maps custom AppError statusCode and hides stack trace in NODE_ENV=test', () => {
      const res = createMockRes();
      const origErr = console.error;
      console.error = () => {};
      try {
        errorHandler(new AppError(409, 'Slot conflict'), { method: 'POST', url: '/api/bookings' }, res, () => {});
      } finally {
        console.error = origErr;
      }
      assert.equal(res.statusCode, 409);
      assert.equal(res.body.message, 'Slot conflict');
      assert.equal('stack' in res.body, false);
    });

    it('errorHandler defaults unexpected Error to HTTP 500 or existing res.statusCode >= 400', () => {
      const res500 = createMockRes();
      const res422 = createMockRes();
      res422.statusCode = 422;
      const origErr = console.error;
      console.error = () => {};
      try {
        errorHandler(new Error('Boom'), { method: 'GET', url: '/api/test' }, res500, () => {});
        errorHandler(new Error(''), { method: 'GET', url: '/api/test' }, res422, () => {});
      } finally {
        console.error = origErr;
      }
      assert.equal(res500.statusCode, 500);
      assert.equal(res500.body.message, 'Boom');
      assert.equal(res422.statusCode, 422);
      assert.equal(res422.body.message, 'Internal Server Error');
    });
  });
});
