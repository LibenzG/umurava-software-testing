import { Router } from 'express';
import {
  getAdminStats,
  getArtisansQueue,
  verifyArtisan,
  verifyCertificate,
  getUsersList,
  updateUserStatus,
  getAdminReviews,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  verifyArtisanSchema,
  verifyCertificateSchema,
  updateUserStatusSchema,
  getUsersQuerySchema,
  getArtisansQuerySchema,
} from '../validators/admin.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// Strict RBAC: All admin routes require valid authentication and ADMIN role
router.use(authenticate, authorize(ROLES.ADMIN));

// Platform metrics & aggregated dashboard stats
router.get('/stats', getAdminStats);

// Artisan verification queue & actions
router.get('/artisans', validateRequest(getArtisansQuerySchema, 'query'), getArtisansQueue);
router.patch('/artisans/:id/verify', validateRequest(verifyArtisanSchema), verifyArtisan);

// Certificate audits & actions
router.patch('/certificates/:id/verify', validateRequest(verifyCertificateSchema), verifyCertificate);

// User administration & soft deactivation
router.get('/users', validateRequest(getUsersQuerySchema, 'query'), getUsersList);
router.patch('/users/:id/status', validateRequest(updateUserStatusSchema), updateUserStatus);

// Reviews moderation list
router.get('/reviews', getAdminReviews);

export default router;
