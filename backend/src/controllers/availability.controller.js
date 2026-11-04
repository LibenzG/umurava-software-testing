import prisma from '../config/prisma.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { computeFreeWindows, generateBookableSlots } from '../utils/availability.js';
import { VERIFICATION_STATUSES } from '../constants/enums.js';

/**
 * Public Endpoint: Get free time windows and bookable slots for an artisan on a specific date
 * GET /api/artisans/:id/availability?date=YYYY-MM-DD
 */
export const getArtisanAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return errorResponse(res, 400, 'date query parameter is required (YYYY-MM-DD)');
    }

    // Verify artisan exists and is approved
    const artisan = await prisma.artisanProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!artisan || artisan.verificationStatus !== VERIFICATION_STATUSES.APPROVED || !artisan.user?.isActive) {
      return errorResponse(res, 404, 'Approved artisan profile not found');
    }

    // Parse date in UTC (dates are stored at midnight UTC)
    const targetDateObj = new Date(`${date}T00:00:00.000Z`);
    const nextDayObj = new Date(`${date}T23:59:59.999Z`);
    const dayOfWeek = targetDateObj.getUTCDay(); // 0 = Sunday, 1 = Monday, ... 6 = Saturday

    // 1. Check if the artisan has marked this date as an exclusion (day off)
    const exclusion = await prisma.dateExclusion.findFirst({
      where: {
        artisanProfileId: id,
        date: {
          gte: targetDateObj,
          lte: nextDayObj,
        },
      },
    });

    if (exclusion) {
      return successResponse(res, 200, 'Artisan is not available on this date (day off)', {
        date,
        dayOfWeek,
        isAvailable: false,
        isDayOff: true,
        reason: exclusion.reason || 'Personal day off',
        freeWindows: [],
        availableSlots: [],
        bookedSlots: [],
      });
    }

    // 2. Query recurring weekly availability slots for that day of week
    const weeklySlots = await prisma.availabilitySlot.findMany({
      where: {
        artisanProfileId: id,
        dayOfWeek,
        isAvailable: true,
      },
      orderBy: { startTime: 'asc' },
    });

    if (weeklySlots.length === 0) {
      return successResponse(res, 200, 'Artisan does not work on this day of week', {
        date,
        dayOfWeek,
        isAvailable: false,
        isWorkingDay: false,
        freeWindows: [],
        availableSlots: [],
        bookedSlots: [],
      });
    }

    // 3. Query existing active bookings for this date (excluding cancelled/soft-deleted)
    const activeBookings = await prisma.booking.findMany({
      where: {
        artisanProfileId: id,
        scheduledDate: {
          gte: targetDateObj,
          lte: nextDayObj,
        },
        status: { in: ['PENDING', 'ACCEPTED', 'IN_PROGRESS'] },
        deletedAt: null,
      },
      select: {
        startTime: true,
        endTime: true,
        status: true,
      },
      orderBy: { startTime: 'asc' },
    });

    // 4. Compute remaining free time windows and discrete slots
    const workingWindows = weeklySlots.map((s) => ({
      startTime: s.startTime,
      endTime: s.endTime,
    }));

    const bookedIntervals = activeBookings.map((b) => ({
      startTime: b.startTime,
      endTime: b.endTime,
    }));

    const freeWindows = computeFreeWindows(workingWindows, bookedIntervals);
    const availableSlots = generateBookableSlots(freeWindows, 60);

    return successResponse(res, 200, 'Artisan availability retrieved', {
      date,
      dayOfWeek,
      isAvailable: freeWindows.length > 0,
      isWorkingDay: true,
      freeWindows,
      availableSlots,
      workingHours: workingWindows,
      bookedSlots: bookedIntervals,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Artisan Self-Management: Get own schedule, slots and days off
 * GET /api/artisans/me/availability
 */
export const getMyAvailability = async (req, res, next) => {
  try {
    const artisan = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        availabilitySlots: {
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
        dateExclusions: {
          orderBy: { date: 'asc' },
        },
      },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    return successResponse(res, 200, 'Availability schedule retrieved', {
      weeklySlots: artisan.availabilitySlots,
      dateExclusions: artisan.dateExclusions.map((d) => ({
        id: d.id,
        date: d.date.toISOString().split('T')[0],
        reason: d.reason,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Artisan Self-Management: Replace weekly recurring slots
 * PUT /api/artisans/me/availability/slots
 */
export const updateWeeklySlots = async (req, res, next) => {
  try {
    const artisan = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    const { slots } = req.body;

    // Atomically replace slots inside a transaction
    const updatedSlots = await prisma.$transaction(async (tx) => {
      await tx.availabilitySlot.deleteMany({
        where: { artisanProfileId: artisan.id },
      });

      const created = await Promise.all(
        slots.map((s) =>
          tx.availabilitySlot.create({
            data: {
              artisanProfileId: artisan.id,
              dayOfWeek: s.dayOfWeek,
              startTime: s.startTime,
              endTime: s.endTime,
              isAvailable: s.isAvailable !== false,
            },
          })
        )
      );

      return created;
    });

    return successResponse(res, 200, 'Weekly availability slots updated successfully', updatedSlots);
  } catch (error) {
    next(error);
  }
};

/**
 * Artisan Self-Management: Add a date exclusion (day off)
 * POST /api/artisans/me/availability/exclusions
 */
export const createDateExclusion = async (req, res, next) => {
  try {
    const artisan = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    const { date, reason } = req.body;
    const targetDateObj = new Date(`${date}T00:00:00.000Z`);

    // Check if already excluded
    const existing = await prisma.dateExclusion.findFirst({
      where: {
        artisanProfileId: artisan.id,
        date: targetDateObj,
      },
    });

    if (existing) {
      return errorResponse(res, 409, 'This date is already marked as excluded (day off)');
    }

    const exclusion = await prisma.dateExclusion.create({
      data: {
        artisanProfileId: artisan.id,
        date: targetDateObj,
        reason: reason || 'Day off',
      },
    });

    return successResponse(res, 201, 'Day off added successfully', {
      id: exclusion.id,
      date: exclusion.date.toISOString().split('T')[0],
      reason: exclusion.reason,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Artisan Self-Management: Delete a date exclusion (remove day off)
 * DELETE /api/artisans/me/availability/exclusions/:id
 */
export const deleteDateExclusion = async (req, res, next) => {
  try {
    const artisan = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!artisan) {
      return errorResponse(res, 404, 'Artisan profile not found');
    }

    const { id } = req.params;

    const exclusion = await prisma.dateExclusion.findUnique({
      where: { id },
    });

    if (!exclusion || exclusion.artisanProfileId !== artisan.id) {
      return errorResponse(res, 404, 'Date exclusion not found');
    }

    await prisma.dateExclusion.delete({
      where: { id },
    });

    return successResponse(res, 200, 'Day off removed successfully');
  } catch (error) {
    next(error);
  }
};
