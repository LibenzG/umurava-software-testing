import { Router } from 'express';
import {
  createBooking,
  getBookings,
  getBookingById,
  updateBookingStatus,
  deleteBooking,
} from '../controllers/booking.controller.js';
import {
  getBookingMessages,
  sendMessage,
  markMessagesAsRead,
} from '../controllers/message.controller.js';
import {
  initiatePayment,
  confirmCashPayment,
  getBookingPayment,
} from '../controllers/payment.controller.js';
import { createReview } from '../controllers/review.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  createBookingSchema,
  updateBookingStatusSchema,
  bookingFilterSchema,
} from '../validators/booking.validator.js';
import {
  sendMessageSchema,
  getMessagesQuerySchema,
} from '../validators/message.validator.js';
import {
  initiatePaymentSchema,
  confirmCashPaymentSchema,
} from '../validators/payment.validator.js';
import { createReviewSchema } from '../validators/review.validator.js';
import { ROLES } from '../constants/enums.js';

const router = Router();

// Apply authentication to all booking routes
router.use(authenticate);

// POST /api/bookings: CLIENT only
router.post(
  '/',
  authorize(ROLES.CLIENT),
  validateRequest(createBookingSchema),
  createBooking
);

// GET /api/bookings: List bookings for current user (or all if admin)
router.get(
  '/',
  validateRequest(bookingFilterSchema, 'query'),
  getBookings
);

// GET /api/bookings/:id: Details for participants or admin
router.get('/:id', getBookingById);

// PATCH /api/bookings/:id/status: Status transition
router.patch(
  '/:id/status',
  validateRequest(updateBookingStatusSchema),
  updateBookingStatus
);

// DELETE /api/bookings/:id: Soft delete
router.delete('/:id', deleteBooking);

// ==========================================
// CHAT / MESSAGING (per booking)
// ==========================================
router.get(
  '/:id/messages',
  validateRequest(getMessagesQuerySchema, 'query'),
  getBookingMessages
);

router.post(
  '/:id/messages',
  validateRequest(sendMessageSchema),
  sendMessage
);

router.patch(
  '/:id/messages/read',
  markMessagesAsRead
);

// ==========================================
// PAYMENTS (per booking, simulated)
// ==========================================
router.post(
  '/:id/payments/initiate',
  authorize(ROLES.CLIENT),
  validateRequest(initiatePaymentSchema),
  initiatePayment
);

router.post(
  '/:id/payments/confirm-cash',
  authorize(ROLES.ARTISAN),
  validateRequest(confirmCashPaymentSchema),
  confirmCashPayment
);

router.get(
  '/:id/payment',
  getBookingPayment
);

// ==========================================
// REVIEWS (per booking)
// ==========================================
router.post(
  '/:id/reviews',
  authorize(ROLES.CLIENT),
  validateRequest(createReviewSchema),
  createReview
);

export default router;
