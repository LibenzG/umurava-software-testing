import { Router } from 'express';
import { getPaymentHistory } from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// GET /api/payments: User payment history
router.get('/', authenticate, getPaymentHistory);

export default router;
