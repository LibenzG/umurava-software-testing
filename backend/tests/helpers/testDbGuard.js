/**
 * Fail-closed Test Environment Safety Guard for SENG 8325 (Group E)
 *
 * Pure environment inspection helper (ZERO Prisma imports, ZERO DB connections).
 * Ensures automated tests can NEVER accidentally target:
 *   - seng8325_dev.db (Testing workspace synthetic development database)
 *   - dev.db          (Original Software Modeling database)
 *   - Ports 5000 / 5001 (Live Modeling / Testing dev servers)
 */

export function assertSafeTestEnvironment(env = process.env) {
  const nodeEnv = env?.NODE_ENV;
  const databaseUrl = env?.DATABASE_URL;
  const port = env?.PORT !== undefined ? String(env.PORT) : undefined;

  if (nodeEnv !== 'test') {
    throw new Error(
      `SAFETY ABORT: Automated tests require NODE_ENV="test" (received "${nodeEnv ?? 'undefined'}"). ` +
        'Run Node with --env-file=.env.test.'
    );
  }

  if (!databaseUrl || typeof databaseUrl !== 'string') {
    throw new Error(
      'SAFETY ABORT: DATABASE_URL is missing. Automated tests must explicitly point to seng8325_test.db.'
    );
  }

  const normalizedUrl = databaseUrl.replace(/\\/g, '/').trim();

  // Explicitly block original Modeling DB and Testing synthetic dev DB
  if (/(^|\/)dev\.db$/i.test(normalizedUrl) || /seng8325_dev\.db/i.test(normalizedUrl)) {
    throw new Error(
      `SAFETY ABORT: DATABASE_URL ("${databaseUrl}") points to a protected development database! ` +
        'Automated tests are strictly restricted to seng8325_test.db.'
    );
  }

  if (!/seng8325_test\.db$/i.test(normalizedUrl)) {
    throw new Error(
      `SAFETY ABORT: DATABASE_URL ("${databaseUrl}") must end with "seng8325_test.db".`
    );
  }

  if (port === '5000' || port === '5001') {
    throw new Error(
      `SAFETY ABORT: PORT="${port}" is reserved for live development servers (5000=Modeling, 5001=Testing Dev). ` +
        'Use PORT=5002 or an ephemeral port (0) for automated tests.'
    );
  }

  return {
    safe: true,
    nodeEnv,
    databaseUrl: normalizedUrl,
    port: port || 'ephemeral',
  };
}

export default assertSafeTestEnvironment;
