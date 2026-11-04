import prisma from '../config/prisma.js';
import { errorResponse, successResponse } from '../utils/response.js';
import { BOOKING_STATUSES, NOTIFICATION_TYPES, ROLES } from '../constants/enums.js';

/**
 * Recalculate average rating and total reviews for an artisan profile,
 * strictly excluding any reviews flagged as isHidden = true.
 */
export const recalculateArtisanRating = async (tx, artisanProfileId) => {
  const activeReviews = await tx.review.findMany({
    where: {
      artisanProfileId,
      isHidden: false,
    },
    select: { rating: true },
  });

  const totalReviews = activeReviews.length;
  const sumRatings = activeReviews.reduce((sum, r) => sum + r.rating, 0);
  const averageRating =
    totalReviews > 0 ? Math.round((sumRatings / totalReviews) * 10) / 10 : 0.0;

  await tx.artisanProfile.update({
    where: { id: artisanProfileId },
    data: { averageRating, totalReviews },
  });

  return { averageRating, totalReviews };
};

/**
 * POST /api/bookings/:id/reviews
 * Submit a review for a completed booking (CLIENT only)
 */
export const createReview = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;
    const { rating, comment } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: { select: { id: true, userId: true } },
        review: true,
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Role check: Only the booking client can review
    if (booking.clientId !== req.user.id) {
      return errorResponse(res, 403, 'Only the client who booked this service can submit a review');
    }

    // Booking status check: Booking must be COMPLETED
    if (booking.status !== BOOKING_STATUSES.COMPLETED) {
      return errorResponse(
        res,
        400,
        `Reviews can only be submitted for completed bookings. Current status is ${booking.status}.`
      );
    }

    // Exactly 1 review per booking check
    if (booking.review) {
      return errorResponse(res, 400, 'A review has already been submitted for this booking');
    }

    // Atomic transaction: Create review + recalculate artisan stats + notify artisan
    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          bookingId,
          clientId: req.user.id,
          artisanProfileId: booking.artisanProfileId,
          rating,
          comment: comment.trim(),
        },
        include: {
          client: {
            select: { id: true, fullName: true, avatarUrl: true },
          },
        },
      });

      const updatedStats = await recalculateArtisanRating(tx, booking.artisanProfileId);

      // Notify artisan of new review
      await tx.notification.create({
        data: {
          userId: booking.artisanProfile.userId,
          type: NOTIFICATION_TYPES.REVIEW_SUBMITTED,
          title: 'New Review Received',
          message: `${req.user.fullName} gave you a ${rating}-star review for booking #${booking.bookingNumber}.`,
          linkUrl: `/dashboard?booking=${bookingId}`,
        },
      });

      return { review, updatedStats };
    });

    return successResponse(res, 201, 'Review submitted successfully', result);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/reviews/:id/reply
 * Artisan posts a single public response to a client review
 */
export const replyReview = async (req, res, next) => {
  try {
    const { id: reviewId } = req.params;
    const { reply } = req.body;

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        artisanProfile: { select: { userId: true } },
        booking: { select: { bookingNumber: true } },
      },
    });

    if (!review) {
      return errorResponse(res, 404, 'Review not found');
    }

    // Role check: Only the artisan who received the review can reply
    if (review.artisanProfile.userId !== req.user.id) {
      return errorResponse(res, 403, 'Only the reviewed artisan can reply to this review');
    }

    // Limit to 1 reply per review
    if (review.artisanReply) {
      return errorResponse(res, 400, 'You have already replied to this review');
    }

    const updatedReview = await prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: {
          artisanReply: reply.trim(),
          artisanRepliedAt: new Date(),
        },
        include: {
          client: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      });

      // Notify client that artisan replied
      await tx.notification.create({
        data: {
          userId: review.clientId,
          type: NOTIFICATION_TYPES.SYSTEM,
          title: 'Artisan Replied to Your Review',
          message: `The artisan replied to your review on booking #${review.booking.bookingNumber}.`,
          linkUrl: `/dashboard?booking=${review.bookingId}`,
        },
      });

      return updated;
    });

    return successResponse(res, 200, 'Artisan reply posted successfully', updatedReview);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/reviews/:id/hide
 * Admin moderation: Hide or unhide abusive/inappropriate reviews
 */
export const hideReview = async (req, res, next) => {
  try {
    const { id: reviewId } = req.params;
    const { isHidden, reason } = req.body;

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return errorResponse(res, 404, 'Review not found');
    }

    // Atomic transaction: update review isHidden and recompute artisan stats
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: {
          isHidden,
          hiddenReason: isHidden ? reason || 'Violated community guidelines' : null,
        },
      });

      const updatedStats = await recalculateArtisanRating(tx, review.artisanProfileId);

      return { review: updated, updatedStats };
    });

    return successResponse(
      res,
      200,
      `Review ${isHidden ? 'hidden' : 'unhidden'} successfully. Artisan stats recalculated.`,
      result
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/artisans/:id/reviews
 * Get public reviews for an artisan profile
 */
export const getArtisanReviews = async (req, res, next) => {
  try {
    const { id: artisanProfileId } = req.params;
    const { page = 1, limit = 10, includeHidden } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    // Verify artisan profile exists
    const artisan = await prisma.artisanProfile.findUnique({
      where: { id: artisanProfileId },
      select: { id: true, averageRating: true, totalReviews: true },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    const where = { artisanProfileId };

    // Only admin can view hidden reviews
    const isAdmin = req.user && req.user.role === ROLES.ADMIN;
    if (!isAdmin || includeHidden !== 'true') {
      where.isHidden = false;
    }

    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          client: {
            select: { id: true, fullName: true, avatarUrl: true },
          },
        },
      }),
    ]);

    return successResponse(res, 200, 'Artisan reviews retrieved', {
      reviews,
      stats: {
        averageRating: artisan.averageRating,
        totalReviews: artisan.totalReviews,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};
