import { Router } from 'express';
import authRoutes from './auth.routes.js';
import categoryRoutes from './category.routes.js';
import artisanRoutes from './artisan.routes.js';
import bookingRoutes from './booking.routes.js';
import paymentRoutes from './payment.routes.js';
import reviewRoutes from './review.routes.js';
import notificationRoutes from './notification.routes.js';
import adminRoutes from './admin.routes.js';
import { ALL_RWANDA_DISTRICTS, RWANDA_DISTRICTS_BY_PROVINCE } from '../constants/districts.js';

const router = Router();

// Subsystem Routers
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/artisans', artisanRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

/**
 * Health check endpoint
 * GET /api/health
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Umurava API is healthy and operational',
    timestamp: new Date().toISOString(),
    system: {
      name: 'Umurava Artisan Booking System',
      institution: 'AUCA Software Modeling Project 2026',
      location: 'Kigali, Rwanda',
      environment: process.env.NODE_ENV || 'development',
    },
  });
});

/**
 * Metadata endpoint: Get all 30 Rwandan districts organized by province
 * GET /api/districts
 */
router.get('/districts', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Retrieved 30 Rwandan administrative districts',
    data: {
      provinces: RWANDA_DISTRICTS_BY_PROVINCE,
      allDistricts: ALL_RWANDA_DISTRICTS,
    },
  });
});

export default router;
