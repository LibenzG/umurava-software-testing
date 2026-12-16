/**
 * Synchronous ESM Pre-Import Guard for Phase 2 Functional & Integration Tests.
 *
 * Must be imported FIRST before any module that imports Prisma or Express app,
 * guaranteeing that process.env is verified against .env.test (seng8325_test.db)
 * prior to PrismaClient initialization.
 */
import { assertSafeTestEnvironment } from './testDbGuard.js';

export const verifiedTestEnv = assertSafeTestEnvironment(process.env);
