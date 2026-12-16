import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeTestEnvironment } from '../helpers/testDbGuard.js';

describe('UT-ENV: Database & Environment Safety Guard (testDbGuard.js)', () => {
  it('accepts the active .env.test process environment (seng8325_test.db, NODE_ENV=test, PORT=5002)', () => {
    const result = assertSafeTestEnvironment();
    assert.equal(result.safe, true);
    assert.equal(result.nodeEnv, 'test');
    assert.match(result.databaseUrl, /seng8325_test\.db$/i);
    assert.notEqual(result.port, '5000');
    assert.notEqual(result.port, '5001');
  });

  it('aborts when NODE_ENV is not "test"', () => {
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'development',
          DATABASE_URL: 'file:./seng8325_test.db',
          PORT: '5002',
        }),
      /NODE_ENV="test"/
    );
  });

  it('aborts when DATABASE_URL points to seng8325_dev.db', () => {
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'test',
          DATABASE_URL: 'file:./seng8325_dev.db',
          PORT: '5002',
        }),
      /protected development database/
    );
  });

  it('aborts when DATABASE_URL points to Modeling dev.db', () => {
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'test',
          DATABASE_URL: 'file:./dev.db',
          PORT: '5002',
        }),
      /protected development database/
    );
  });

  it('aborts when DATABASE_URL is missing or points to an unrecognized DB', () => {
    assert.throws(
      () => assertSafeTestEnvironment({ NODE_ENV: 'test', PORT: '5002' }),
      /DATABASE_URL is missing/
    );
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'test',
          DATABASE_URL: 'file:./random.db',
          PORT: '5002',
        }),
      /must end with "seng8325_test\.db"/
    );
  });

  it('aborts when PORT is 5000 (Modeling) or 5001 (Testing Dev)', () => {
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'test',
          DATABASE_URL: 'file:./seng8325_test.db',
          PORT: '5000',
        }),
      /PORT="5000"/
    );
    assert.throws(
      () =>
        assertSafeTestEnvironment({
          NODE_ENV: 'test',
          DATABASE_URL: 'file:./seng8325_test.db',
          PORT: '5001',
        }),
      /PORT="5001"/
    );
  });
});
