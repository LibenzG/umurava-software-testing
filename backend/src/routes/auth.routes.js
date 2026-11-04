import { Router } from 'express';
import {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/auth.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// ==========================================
// PUBLIC AUTH ROUTES (Rate Limited)
// ==========================================
router.post(
  '/register',
  authRateLimiter,
  validateRequest(registerSchema),
  register
);

router.post(
  '/login',
  authRateLimiter,
  validateRequest(loginSchema),
  login
);

// ==========================================
// AUTHENTICATED USER ROUTES
// ==========================================
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validateRequest(updateProfileSchema), updateMe);
router.post(
  '/change-password',
  authenticate,
  validateRequest(changePasswordSchema),
  changePassword
);

// ==========================================
// ROLE-BASED ACCESS CONTROL (RBAC) TEST ROUTES
// (Proves authorization guards per user specification)
// ==========================================
router.get(
  '/test/client',
  authenticate,
  authorize(ROLES.CLIENT),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Access granted: You are authorized as a CLIENT.',
      user: { id: req.user.id, role: req.user.role },
    });
  }
);

router.get(
  '/test/artisan',
  authenticate,
  authorize(ROLES.ARTISAN),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Access granted: You are authorized as an ARTISAN.',
      user: { id: req.user.id, role: req.user.role },
    });
  }
);

router.get(
  '/test/admin',
  authenticate,
  authorize(ROLES.ADMIN),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Access granted: You are authorized as an ADMIN.',
      user: { id: req.user.id, role: req.user.role },
    });
  }
);

export default router;
