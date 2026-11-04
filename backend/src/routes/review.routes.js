import { Router } from 'express';
import { replyReview, hideReview } from '../controllers/review.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  replyReviewSchema,
  hideReviewSchema,
} from '../validators/review.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// Apply authentication to all review management routes
router.use(authenticate);

// POST /api/reviews/:id/reply: ARTISAN only
router.post(
  '/:id/reply',
  authorize(ROLES.ARTISAN),
  validateRequest(replyReviewSchema),
  replyReview
);

// PATCH /api/reviews/:id/hide: ADMIN only
router.patch(
  '/:id/hide',
  authorize(ROLES.ADMIN),
  validateRequest(hideReviewSchema),
  hideReview
);

export default router;
