/**
 * Centralized JWT Configuration Helper
 * Ensures token signing and verification always use the same configured secret
 * and fail safely if JWT_SECRET is missing or blank (no predictable fallback).
 */
export const getJwtSecret = (env = process.env) => {
  const secret = typeof env?.JWT_SECRET === 'string' ? env.JWT_SECRET.trim() : '';
  if (!secret) {
    throw new Error(
      'Server configuration error: JWT_SECRET environment variable is required and must be a non-empty string.'
    );
  }
  return secret;
};
