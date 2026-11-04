import prisma from '../config/prisma.js';
import { errorResponse, successResponse } from '../utils/response.js';
import { NOTIFICATION_TYPES, ROLES, VERIFICATION_STATUSES } from '../constants/enums.js';

/**
 * GET /api/admin/stats
 * Dashboard platform metrics & aggregations
 */
export const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      usersByRole,
      artisansByStatus,
      bookingsByStatus,
      paidPaymentsSum,
      topArtisans,
      recentBookings,
    ] = await Promise.all([
      // Total active users
      prisma.user.count({ where: { deletedAt: null } }),

      // Users grouped by role
      prisma.user.groupBy({
        by: ['role'],
        _count: { id: true },
        where: { deletedAt: null },
      }),

      // Artisans grouped by verification status
      prisma.artisanProfile.groupBy({
        by: ['verificationStatus'],
        _count: { id: true },
      }),

      // Bookings grouped by status
      prisma.booking.groupBy({
        by: ['status'],
        _count: { id: true },
        where: { deletedAt: null },
      }),

      // Total completed payments in RWF
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'PAID' },
      }),

      // Top 5 highest rated approved artisans
      prisma.artisanProfile.findMany({
        where: { verificationStatus: VERIFICATION_STATUSES.APPROVED },
        take: 5,
        orderBy: [{ averageRating: 'desc' }, { totalReviews: 'desc' }],
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true, email: true } },
          category: { select: { id: true, name: true } },
        },
      }),

      // 5 most recent bookings
      prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        where: { deletedAt: null },
        include: {
          client: { select: { id: true, fullName: true, avatarUrl: true } },
          artisanProfile: {
            include: {
              user: { select: { id: true, fullName: true } },
              category: { select: { name: true } },
            },
          },
          payment: true,
        },
      }),
    ]);

    // Format role counts map
    const rolesMap = { CLIENT: 0, ARTISAN: 0, ADMIN: 0 };
    usersByRole.forEach((g) => {
      rolesMap[g.role] = g._count.id;
    });

    // Format artisan status counts map
    const verificationMap = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    artisansByStatus.forEach((g) => {
      verificationMap[g.verificationStatus] = g._count.id;
    });

    // Format bookings map
    const bookingsMap = {};
    bookingsByStatus.forEach((g) => {
      bookingsMap[g.status] = g._count.id;
    });

    const totalSimulatedRevenue = paidPaymentsSum._sum.amount || 0;

    return successResponse(res, 200, 'Admin metrics loaded successfully', {
      users: {
        total: totalUsers,
        byRole: rolesMap,
      },
      artisans: {
        total: Object.values(verificationMap).reduce((a, b) => a + b, 0),
        byStatus: verificationMap,
      },
      bookings: {
        total: Object.values(bookingsMap).reduce((a, b) => a + b, 0),
        byStatus: bookingsMap,
      },
      revenue: {
        totalRwf: totalSimulatedRevenue,
        formatted: `${totalSimulatedRevenue.toLocaleString()} RWF`,
        isSimulated: true,
        notice: 'SIMULATED TRANSACTIONS (AUCA Class Project Demo)',
      },
      topArtisans,
      recentBookings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/artisans
 * Artisan verification queue: lists artisans with unmasked National ID
 */
export const getArtisansQueue = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    if (status) {
      where.verificationStatus = status;
    }

    const [total, artisans] = await Promise.all([
      prisma.artisanProfile.count({ where }),
      prisma.artisanProfile.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              avatarUrl: true,
              isActive: true,
              createdAt: true,
            },
          },
          category: { select: { id: true, name: true, slug: true } },
          certificates: true,
          portfolioImages: true,
        },
      }),
    ]);

    // Admin receives UNMASKED National ID
    return successResponse(res, 200, 'Artisans queue retrieved', {
      artisans,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/artisans/:id/verify
 * Approve or reject an artisan's profile
 */
export const verifyArtisan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes, rejectionReason } = req.body;

    const artisan = await prisma.artisanProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    const finalNotes =
      status === VERIFICATION_STATUSES.REJECTED
        ? rejectionReason || notes || 'Credentials did not meet standards'
        : notes || 'Credentials and National ID verified';

    const updated = await prisma.$transaction(async (tx) => {
      const updatedProfile = await tx.artisanProfile.update({
        where: { id },
        data: {
          verificationStatus: status,
          verificationNotes: finalNotes,
        },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          category: { select: { name: true } },
          certificates: true,
        },
      });

      // Dispatch notification to artisan
      const isApproved = status === VERIFICATION_STATUSES.APPROVED;
      await tx.notification.create({
        data: {
          userId: artisan.userId,
          type: NOTIFICATION_TYPES.ACCOUNT_VERIFICATION,
          title: isApproved ? 'Profile Approved!' : 'Profile Verification Update',
          message: isApproved
            ? 'Congratulations! Your artisan profile has been approved and is now live on Umurava.'
            : `Your verification was not approved: ${finalNotes}`,
          linkUrl: '/dashboard/artisan',
        },
      });

      return updatedProfile;
    });

    return successResponse(
      res,
      200,
      `Artisan profile ${status.toLowerCase()} successfully`,
      updated
    );
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/certificates/:id/verify
 * Approve or reject an uploaded certificate
 */
export const verifyCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: { artisanProfile: true },
    });

    if (!certificate) {
      return errorResponse(res, 404, 'Certificate not found');
    }

    const updatedCert = await prisma.$transaction(async (tx) => {
      const updated = await tx.certificate.update({
        where: { id },
        data: {
          verificationStatus: status,
          rejectionReason: status === VERIFICATION_STATUSES.REJECTED ? rejectionReason : null,
        },
      });

      // Notify artisan
      await tx.notification.create({
        data: {
          userId: certificate.artisanProfile.userId,
          type: NOTIFICATION_TYPES.ACCOUNT_VERIFICATION,
          title: `Certificate ${status === VERIFICATION_STATUSES.APPROVED ? 'Approved' : 'Rejected'}`,
          message: `Your certificate "${certificate.title}" was ${status.toLowerCase()}${
            rejectionReason ? `: ${rejectionReason}` : '.'
          }`,
          linkUrl: '/dashboard/artisan',
        },
      });

      return updated;
    });

    return successResponse(
      res,
      200,
      `Certificate ${status.toLowerCase()} successfully`,
      updatedCert
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/users
 * Search and filter users list (Admin only)
 */
export const getUsersList = async (req, res, next) => {
  try {
    const { search, role, isActive, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const where = {
      deletedAt: null,
    };

    if (role) {
      where.role = role;
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          avatarUrl: true,
          isActive: true,
          createdAt: true,
          artisanProfile: {
            select: {
              id: true,
              verificationStatus: true,
              category: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    return successResponse(res, 200, 'Users list retrieved', {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/users/:id/status
 * Deactivate or reactivate a user account (Soft toggle)
 */
export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    // Self-deactivation prevention
    if (req.user.id === id) {
      return errorResponse(res, 400, 'Administrators cannot deactivate their own account');
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      return errorResponse(res, 404, 'User not found');
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    return successResponse(
      res,
      200,
      `User ${updatedUser.fullName} ${isActive ? 'reactivated' : 'deactivated'} successfully`,
      updatedUser
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/reviews
 * List all client reviews for admin moderation
 */
export const getAdminReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, isHidden } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    if (isHidden !== undefined) {
      where.isHidden = isHidden === 'true';
    }

    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          artisanProfile: {
            include: {
              user: { select: { fullName: true, email: true } },
              category: { select: { name: true } },
            },
          },
          booking: { select: { bookingNumber: true, serviceDescription: true } },
        },
      }),
    ]);

    return successResponse(res, 200, 'Reviews retrieved for moderation', {
      reviews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};
