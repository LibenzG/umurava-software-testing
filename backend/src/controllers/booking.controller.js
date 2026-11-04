import prisma from '../config/prisma.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { generateBookingNumber } from '../utils/bookingNumber.js';
import { AppError } from '../utils/appError.js';
import { ROLES, BOOKING_STATUSES, VERIFICATION_STATUSES, NOTIFICATION_TYPES } from '../constants/enums.js';

/**
 * Helper to check phone visibility policy:
 * Phone numbers are only visible once booking is in ACCEPTED, IN_PROGRESS, or COMPLETED status.
 */
const sanitizeBookingPhones = (booking, currentUserId, currentUserRole) => {
  const isAcceptedOrBeyond = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status);
  const isAdmin = currentUserRole === ROLES.ADMIN;

  const sanitized = { ...booking };

  if (!isAcceptedOrBeyond && !isAdmin) {
    if (sanitized.client) {
      sanitized.client = {
        ...sanitized.client,
        phone: null,
        phoneNotice: 'Phone number revealed once booking is accepted.',
      };
    }
    if (sanitized.artisanProfile?.user) {
      sanitized.artisanProfile = {
        ...sanitized.artisanProfile,
        user: {
          ...sanitized.artisanProfile.user,
          phone: null,
          phoneNotice: 'Phone number revealed once booking is accepted.',
        },
      };
    }
  }

  // Always strip National ID from public booking objects
  if (sanitized.artisanProfile?.nationalIdNumber && !isAdmin) {
    delete sanitized.artisanProfile.nationalIdNumber;
  }

  return sanitized;
};

/**
 * CLIENT ONLY: Create a new booking request
 * POST /api/bookings
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      artisanProfileId,
      scheduledDate,
      startTime,
      endTime,
      jobDescription,
      serviceDescription,
      address,
      jobAddress,
      district,
      sector,
    } = req.body;

    const description = jobDescription || serviceDescription;
    const locAddress = address || jobAddress;

    // 1. Fetch artisan profile and verify availability
    const artisan = await prisma.artisanProfile.findUnique({
      where: { id: artisanProfileId },
      include: {
        user: true,
        category: true,
      },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    if (artisan.verificationStatus !== VERIFICATION_STATUSES.APPROVED || !artisan.user?.isActive) {
      return errorResponse(res, 400, 'Artisan is not approved for public bookings');
    }

    // 2. Prevent artisan from booking themselves
    if (artisan.userId === req.user.id) {
      return errorResponse(res, 400, 'Artisans cannot book their own services');
    }

    // 3. Prevent past date/time booking (in Kigali CAT / UTC+2)
    const appointmentDateTime = new Date(`${scheduledDate}T${startTime}:00+02:00`);
    const now = new Date();
    if (appointmentDateTime < now) {
      return errorResponse(res, 400, 'Cannot book an appointment in the past');
    }

    const scheduledDateObj = new Date(`${scheduledDate}T00:00:00.000Z`);
    const nextDayObj = new Date(`${scheduledDate}T23:59:59.999Z`);
    const dayOfWeek = scheduledDateObj.getUTCDay();

    // 4. Check date exclusion (days off)
    const exclusion = await prisma.dateExclusion.findFirst({
      where: {
        artisanProfileId,
        date: {
          gte: scheduledDateObj,
          lte: nextDayObj,
        },
      },
    });

    if (exclusion) {
      return errorResponse(
        res,
        400,
        `Artisan is not available on this date (${exclusion.reason || 'Day off'})`
      );
    }

    // 5. Verify requested slot falls within artisan's weekly schedule
    const matchingSlot = await prisma.availabilitySlot.findFirst({
      where: {
        artisanProfileId,
        dayOfWeek,
        isAvailable: true,
        startTime: { lte: startTime },
        endTime: { gte: endTime },
      },
    });

    if (!matchingSlot) {
      return errorResponse(
        res,
        400,
        "Requested time slot falls outside the artisan's weekly working hours"
      );
    }

    // 6. Calculate agreed price in RWF
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const durationHours = (endH * 60 + endM - (startH * 60 + startM)) / 60;

    let agreedPrice = artisan.startingPrice;
    if (artisan.priceType === 'HOURLY') {
      agreedPrice = Math.round(durationHours * artisan.startingPrice);
    }

    // 7. Atomic transaction with overlap check (No double booking)
    const booking = await prisma.$transaction(async (tx) => {
      // Find existing active bookings on the same date for this artisan
      const existingBookings = await tx.booking.findMany({
        where: {
          artisanProfileId,
          scheduledDate: {
            gte: scheduledDateObj,
            lte: nextDayObj,
          },
          status: { in: [BOOKING_STATUSES.PENDING, BOOKING_STATUSES.ACCEPTED, BOOKING_STATUSES.IN_PROGRESS] },
          deletedAt: null,
        },
      });

      // Overlap condition: newStart < existingEnd AND newEnd > existingStart
      const hasOverlap = existingBookings.some((existing) => {
        return startTime < existing.endTime && endTime > existing.startTime;
      });

      if (hasOverlap) {
        throw new AppError(409, 'This time slot is no longer available as another booking overlaps with it');
      }

      const bookingNumber = generateBookingNumber();

      const createdBooking = await tx.booking.create({
        data: {
          bookingNumber,
          clientId: req.user.id,
          artisanProfileId,
          categoryId: artisan.categoryId,
          serviceDescription: description,
          jobAddress: locAddress,
          district,
          sector: sector || '',
          scheduledDate: scheduledDateObj,
          startTime,
          endTime,
          estimatedDurationHours: durationHours,
          agreedPrice,
          status: BOOKING_STATUSES.PENDING,
        },
        include: {
          artisanProfile: {
            include: {
              user: {
                select: { id: true, fullName: true, phone: true, avatarUrl: true },
              },
              category: true,
            },
          },
          client: {
            select: { id: true, fullName: true, phone: true, avatarUrl: true },
          },
        },
      });

      // Notification for Artisan
      await tx.notification.create({
        data: {
          userId: artisan.userId,
          title: 'New Booking Request',
          message: `${req.user.fullName} requested a booking for ${scheduledDate} (${startTime} - ${endTime}).`,
          type: NOTIFICATION_TYPES.BOOKING_UPDATE,
          linkUrl: `/dashboard/artisan?booking=${createdBooking.id}`,
        },
      });

      return createdBooking;
    });

    const sanitized = sanitizeBookingPhones(booking, req.user.id, req.user.role);
    return successResponse(res, 201, 'Booking request created successfully', sanitized);
  } catch (error) {
    next(error);
  }
};

/**
 * Strict Status Transition Flow
 * PATCH /api/bookings/:id/status
 */
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: targetStatus, reason, cancellationReason, declinedReason } = req.body;
    const actualReason = reason || cancellationReason || declinedReason;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        artisanProfile: {
          include: {
            user: {
              select: { id: true, fullName: true, phone: true, avatarUrl: true },
            },
          },
        },
        client: {
          select: { id: true, fullName: true, phone: true, avatarUrl: true },
        },
      },
    });

    if (!booking || booking.deletedAt) {
      return errorResponse(res, 404, 'Booking not found');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isClient && !isArtisan && !isAdmin) {
      return errorResponse(res, 403, 'You do not have permission to modify this booking');
    }

    const currentStatus = booking.status;

    // Validate Transition Rules
    let isValidTransition = false;
    let allowedActor = null;

    if (isAdmin) {
      isValidTransition = true;
    } else if (currentStatus === BOOKING_STATUSES.PENDING) {
      if (targetStatus === BOOKING_STATUSES.ACCEPTED || targetStatus === BOOKING_STATUSES.DECLINED) {
        isValidTransition = isArtisan;
        allowedActor = 'artisan';
      } else if (targetStatus === BOOKING_STATUSES.CANCELLED) {
        isValidTransition = isClient || isArtisan;
        allowedActor = 'client or artisan';
      }
    } else if (currentStatus === BOOKING_STATUSES.ACCEPTED) {
      if (targetStatus === BOOKING_STATUSES.IN_PROGRESS) {
        isValidTransition = isArtisan;
        allowedActor = 'artisan';
      } else if (targetStatus === BOOKING_STATUSES.CANCELLED) {
        isValidTransition = isClient || isArtisan;
        allowedActor = 'client or artisan';
      }
    } else if (currentStatus === BOOKING_STATUSES.IN_PROGRESS) {
      if (targetStatus === BOOKING_STATUSES.COMPLETED) {
        isValidTransition = isArtisan;
        allowedActor = 'artisan';
      }
    }

    if (!isValidTransition) {
      return errorResponse(
        res,
        400,
        `Cannot transition booking from ${currentStatus} to ${targetStatus}${
          allowedActor ? ` (Only ${allowedActor} can perform this action)` : ''
        }`
      );
    }

    // Prepare update payload
    const updateData = { status: targetStatus };
    if (targetStatus === BOOKING_STATUSES.CANCELLED) {
      updateData.cancellationReason = actualReason || `Cancelled by ${req.user.fullName} (${req.user.role})`;
    } else if (targetStatus === BOOKING_STATUSES.DECLINED) {
      updateData.declinedReason = actualReason || `Declined by artisan`;
    }

    // Execute update and notifications inside a transaction
    const updated = await prisma.$transaction(async (tx) => {
      const updatedBooking = await tx.booking.update({
        where: { id },
        data: updateData,
        include: {
          artisanProfile: {
            include: {
              user: {
                select: { id: true, fullName: true, phone: true, avatarUrl: true },
              },
              category: true,
            },
          },
          client: {
            select: { id: true, fullName: true, phone: true, avatarUrl: true },
          },
        },
      });

      // Notification Dispatch based on transition
      if (targetStatus === BOOKING_STATUSES.ACCEPTED) {
        await tx.notification.create({
          data: {
            userId: booking.clientId,
            title: 'Booking Accepted! ',
            message: `${booking.artisanProfile.user.fullName} accepted booking ${booking.bookingNumber}. Contact details are now unlocked.`,
            type: NOTIFICATION_TYPES.BOOKING_UPDATE,
            linkUrl: `/dashboard/client?booking=${booking.id}`,
          },
        });
      } else if (targetStatus === BOOKING_STATUSES.DECLINED) {
        await tx.notification.create({
          data: {
            userId: booking.clientId,
            title: 'Booking Declined',
            message: `${booking.artisanProfile.user.fullName} was unable to accept booking ${booking.bookingNumber}. Reason: ${actualReason || 'Artisan busy'}`,
            type: NOTIFICATION_TYPES.BOOKING_UPDATE,
            linkUrl: `/dashboard/client`,
          },
        });
      } else if (targetStatus === BOOKING_STATUSES.IN_PROGRESS) {
        await tx.notification.create({
          data: {
            userId: booking.clientId,
            title: 'Job Started',
            message: `${booking.artisanProfile.user.fullName} has started work on booking ${booking.bookingNumber}.`,
            type: NOTIFICATION_TYPES.BOOKING_UPDATE,
            linkUrl: `/dashboard/client?booking=${booking.id}`,
          },
        });
      } else if (targetStatus === BOOKING_STATUSES.COMPLETED) {
        await tx.notification.create({
          data: {
            userId: booking.clientId,
            title: 'Job Completed',
            message: `Work on booking ${booking.bookingNumber} is marked completed! Please rate and review your artisan.`,
            type: NOTIFICATION_TYPES.BOOKING_UPDATE,
            linkUrl: `/dashboard/client?booking=${booking.id}&review=true`,
          },
        });
      } else if (targetStatus === BOOKING_STATUSES.CANCELLED) {
        // Notify the counterpart
        if (isClient) {
          await tx.notification.create({
            data: {
              userId: booking.artisanProfile.userId,
              title: 'Booking Cancelled',
              message: `Client ${req.user.fullName} cancelled booking ${booking.bookingNumber}.`,
              type: NOTIFICATION_TYPES.BOOKING_UPDATE,
              linkUrl: `/dashboard/artisan`,
            },
          });
        } else if (isArtisan) {
          await tx.notification.create({
            data: {
              userId: booking.clientId,
              title: 'Booking Cancelled',
              message: `Artisan ${req.user.fullName} cancelled booking ${booking.bookingNumber}.`,
              type: NOTIFICATION_TYPES.BOOKING_UPDATE,
              linkUrl: `/dashboard/client`,
            },
          });
        }
      }

      return updatedBooking;
    });

    const sanitized = sanitizeBookingPhones(updated, req.user.id, req.user.role);
    return successResponse(res, 200, `Booking status changed to ${targetStatus}`, sanitized);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings: List bookings for current user (or all if admin)
 */
export const getBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = {
      deletedAt: null,
    };

    if (req.user.role === ROLES.CLIENT) {
      where.clientId = req.user.id;
    } else if (req.user.role === ROLES.ARTISAN) {
      where.artisanProfile = { userId: req.user.id };
    }
    // Admin sees all

    if (status) {
      where.status = status;
    }

    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          artisanProfile: {
            include: {
              user: {
                select: { id: true, fullName: true, phone: true, avatarUrl: true },
              },
              category: true,
            },
          },
          client: {
            select: { id: true, fullName: true, phone: true, avatarUrl: true },
          },
          review: true,
          payment: true,
        },
      }),
    ]);

    const sanitized = bookings.map((b) =>
      sanitizeBookingPhones(b, req.user.id, req.user.role)
    );

    return successResponse(res, 200, 'Bookings retrieved successfully', {
      bookings: sanitized,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/:id: Get booking detail
 */
export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        artisanProfile: {
          include: {
            user: {
              select: { id: true, fullName: true, phone: true, avatarUrl: true },
            },
            category: true,
          },
        },
        client: {
          select: { id: true, fullName: true, phone: true, avatarUrl: true },
        },
        payment: true,
        review: true,
      },
    });

    if (!booking || booking.deletedAt) {
      return errorResponse(res, 404, 'Booking not found');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isClient && !isArtisan && !isAdmin) {
      return errorResponse(res, 403, 'You do not have permission to view this booking');
    }

    const sanitized = sanitizeBookingPhones(booking, req.user.id, req.user.role);
    return successResponse(res, 200, 'Booking details retrieved', sanitized);
  } catch (error) {
    next(error);
  }
};

/**
 * Soft Delete Booking: DELETE /api/bookings/:id
 */
export const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { artisanProfile: true },
    });

    if (!booking || booking.deletedAt) {
      return errorResponse(res, 404, 'Booking not found');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isClient && !isArtisan && !isAdmin) {
      return errorResponse(res, 403, 'You do not have permission to delete this booking');
    }

    // Soft delete only
    await prisma.booking.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return successResponse(res, 200, 'Booking deleted successfully (soft-deleted)');
  } catch (error) {
    next(error);
  }
};
