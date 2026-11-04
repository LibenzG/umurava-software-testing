import { Router } from 'express';
import {
  getArtisans,
  getArtisanById,
  getMyArtisanProfile,
  updateMyArtisanProfile,
  uploadPortfolioImage,
  deletePortfolioImage,
  uploadCertificate,
} from '../controllers/artisan.controller.js';
import {
  getArtisanAvailability,
  getMyAvailability,
  updateWeeklySlots,
  createDateExclusion,
  deleteDateExclusion,
} from '../controllers/availability.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  portfolioUpload,
  certificateUpload,
  handleUploadError,
} from '../middleware/upload.middleware.js';
import {
  artisanFilterSchema,
  updateArtisanProfileSchema,
} from '../validators/artisan.validator.js';
import {
  availabilityQuerySchema,
  updateWeeklySlotsSchema,
  createDateExclusionSchema,
} from '../validators/booking.validator.js';
import { getArtisanReviews } from '../controllers/review.controller.js';
import { getArtisanReviewsQuerySchema } from '../validators/review.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// ==========================================
// PUBLIC ARTISAN SEARCH & DETAIL
// ==========================================
router.get('/', validateRequest(artisanFilterSchema, 'query'), getArtisans);

// ==========================================
// ARTISAN SELF-MANAGEMENT ROUTES
// (Must be defined BEFORE /:id route)
// ==========================================
router.get(
  '/me',
  authenticate,
  authorize(ROLES.ARTISAN),
  getMyArtisanProfile
);

router.patch(
  '/me',
  authenticate,
  authorize(ROLES.ARTISAN),
  validateRequest(updateArtisanProfileSchema),
  updateMyArtisanProfile
);

router.get(
  '/me/availability',
  authenticate,
  authorize(ROLES.ARTISAN),
  getMyAvailability
);

router.put(
  '/me/availability/slots',
  authenticate,
  authorize(ROLES.ARTISAN),
  validateRequest(updateWeeklySlotsSchema),
  updateWeeklySlots
);

router.post(
  '/me/availability/exclusions',
  authenticate,
  authorize(ROLES.ARTISAN),
  validateRequest(createDateExclusionSchema),
  createDateExclusion
);

router.delete(
  '/me/availability/exclusions/:id',
  authenticate,
  authorize(ROLES.ARTISAN),
  deleteDateExclusion
);

router.post(
  '/me/portfolio',
  authenticate,
  authorize(ROLES.ARTISAN),
  handleUploadError(portfolioUpload.single('image')),
  uploadPortfolioImage
);

router.delete(
  '/me/portfolio/:id',
  authenticate,
  authorize(ROLES.ARTISAN),
  deletePortfolioImage
);

router.post(
  '/me/certificates',
  authenticate,
  authorize(ROLES.ARTISAN),
  handleUploadError(certificateUpload.single('file')),
  uploadCertificate
);

// ==========================================
// PUBLIC AVAILABILITY & DETAIL ROUTES
// ==========================================
router.get(
  '/:id/availability',
  validateRequest(availabilityQuerySchema, 'query'),
  getArtisanAvailability
);

router.get(
  '/:id/reviews',
  validateRequest(getArtisanReviewsQuerySchema, 'query'),
  getArtisanReviews
);

router.get('/:id', getArtisanById);

export default router;
