import rateLimit from 'express-rate-limit';

/**
 * Rate Limiter for Authentication Endpoints (Login & Register)
 * Protects against brute-force password guessing and bot account spam.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 50, // Relaxed in test mode
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again after 15 minutes.',
  },
});

export default authRateLimiter;
