import { Router } from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// Public: Get all active categories
router.get('/', getCategories);

// Admin-Only Category Management
router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validateRequest(createCategorySchema),
  createCategory
);

router.patch(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validateRequest(updateCategorySchema),
  updateCategory
);

router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  deleteCategory
);

export default router;
