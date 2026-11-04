import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

/**
 * 404 Not Found Middleware
 */
export const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found at ${req.originalUrl}`,
  });
};

/**
 * Centralized Global Error Handler Middleware
 * Normalizes all errors (Zod validation, Prisma constraints, JWT, standard errors)
 * into a uniform JSON response format.
 */
export const errorHandler = (err, req, res, next) => {
  // Handle Zod Validation Errors cleanly without noisy stacktraces
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }

  // Handle Prisma Database Errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation (e.g., duplicate email or phone)
    if (err.code === 'P2002') {
      const target = err.meta?.target ? ` on field: ${err.meta.target}` : '';
      return res.status(409).json({
        success: false,
        message: `A record with this information already exists${target}.`,
      });
    }

    // Record not found
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'The requested record does not exist or has been removed.',
      });
    }

    // Foreign key constraint violation
    if (err.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reference to a related resource.',
      });
    }
  }

  // Log unexpected internal server errors
  console.error(`[Server Error] ${req.method} ${req.url}:`, err.message || err);

  // Handle Custom App Status Codes
  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const message = err.message || 'Internal Server Error';

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
