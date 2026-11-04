import { PrismaClient } from '@prisma/client';

/**
 * Singleton instance of PrismaClient.
 * In development, prevents exhausting database connection limits
 * during hot reloading.
 */

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
