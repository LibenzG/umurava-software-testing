import prisma from '../config/prisma.js';
import { errorResponse, successResponse } from '../utils/response.js';
import {
  BOOKING_STATUSES,
  NOTIFICATION_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  ROLES,
} from '../constants/enums.js';
import {
  isValidMtnPhone,
  isValidAirtelPhone,
  normalizeRwandaPhone,
} from '../utils/phone.js';

/**
 * POST /api/bookings/:id/payments/initiate
 * Initiate or process a payment for a completed booking (CLIENT only)
 */
export const initiatePayment = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;
    const { method, phoneNumber, simulateFailure = false } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: {
          select: {
            userId: true,
            user: { select: { fullName: true } },
          },
        },
        payment: true,
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Role check: Only the client who created the booking can pay
    if (booking.clientId !== req.user.id) {
      return errorResponse(res, 403, 'Only the client who booked this service can initiate payment');
    }

    // Booking status check: Payment allowed only when booking is COMPLETED
    if (booking.status !== BOOKING_STATUSES.COMPLETED) {
      return errorResponse(
        res,
        400,
        `Payment is only allowed for completed bookings. Current status is ${booking.status}.`
      );
    }

    // Idempotency: If already paid, reject any further payment modifications
    if (booking.payment && booking.payment.status === PAYMENT_STATUSES.PAID) {
      return errorResponse(res, 400, 'This booking has already been paid in full');
    }

    // Validate phone number prefix by provider
    let normalizedPhone = null;
    if (method === PAYMENT_METHODS.MTN_MOMO) {
      if (!phoneNumber || !isValidMtnPhone(phoneNumber)) {
        return errorResponse(
          res,
          400,
          'Invalid phone number for MTN Mobile Money. Rwandan MTN numbers must start with 078 or 079.'
        );
      }
      normalizedPhone = normalizeRwandaPhone(phoneNumber);
    } else if (method === PAYMENT_METHODS.AIRTEL_MONEY) {
      if (!phoneNumber || !isValidAirtelPhone(phoneNumber)) {
        return errorResponse(
          res,
          400,
          'Invalid phone number for Airtel Money. Rwandan Airtel numbers must start with 072 or 073.'
        );
      }
      normalizedPhone = normalizeRwandaPhone(phoneNumber);
    } else if (method === PAYMENT_METHODS.CASH) {
      if (phoneNumber) {
        normalizedPhone = normalizeRwandaPhone(phoneNumber) || phoneNumber;
      }
    }

    // Check for simulated failure trigger (demo flag or phone ending in 000)
    const isSimulatedFailure =
      Boolean(simulateFailure) ||
      (normalizedPhone && normalizedPhone.endsWith('000'));

    // Server-enforced amount: Always equals booking.agreedPrice (ignores client-supplied amounts)
    const agreedAmount = booking.agreedPrice;

    if (isSimulatedFailure) {
      // Record payment attempt as FAILED
      const failedPayment = await prisma.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: agreedAmount,
          method,
          phoneNumber: normalizedPhone,
          status: PAYMENT_STATUSES.FAILED,
          failureReason: 'Simulated payment failure: Insufficient funds or USSD prompt declined by user',
          failedAt: new Date(),
          simulated: true,
        },
        update: {
          amount: agreedAmount,
          method,
          phoneNumber: normalizedPhone,
          status: PAYMENT_STATUSES.FAILED,
          failureReason: 'Simulated payment failure: Insufficient funds or USSD prompt declined by user',
          failedAt: new Date(),
          simulated: true,
        },
      });

      return errorResponse(
        res,
        400,
        'Simulated payment failure: Insufficient funds or USSD prompt cancelled by user (SIMULATED)',
        {
          payment: {
            ...failedPayment,
            isSimulated: true,
            notice: 'SIMULATED TRANSACTION (AUCA Demo)',
          },
        }
      );
    }

    // Handle CASH settlement: sets status to PENDING until confirmed by artisan
    if (method === PAYMENT_METHODS.CASH) {
      const cashPayment = await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.upsert({
          where: { bookingId },
          create: {
            bookingId,
            amount: agreedAmount,
            method: PAYMENT_METHODS.CASH,
            phoneNumber: normalizedPhone,
            transactionRef: `CASH-PENDING-${Date.now().toString().slice(-6)}`,
            status: PAYMENT_STATUSES.PENDING,
            simulated: true,
          },
          update: {
            amount: agreedAmount,
            method: PAYMENT_METHODS.CASH,
            phoneNumber: normalizedPhone,
            transactionRef: `CASH-PENDING-${Date.now().toString().slice(-6)}`,
            status: PAYMENT_STATUSES.PENDING,
            failureReason: null,
            failedAt: null,
            simulated: true,
          },
        });

        // Notify artisan to collect cash and confirm
        await tx.notification.create({
          data: {
            userId: booking.artisanProfile.userId,
            type: NOTIFICATION_TYPES.PAYMENT_UPDATE,
            title: 'Cash Payment Pending',
            message: `Client ${req.user.fullName} initiated cash payment of ${agreedAmount.toLocaleString()} RWF for booking #${booking.bookingNumber}. Please confirm once received.`,
            linkUrl: `/dashboard?booking=${bookingId}`,
          },
        });

        return payment;
      });

      return successResponse(
        res,
        200,
        'Cash payment initiated. Awaiting artisan confirmation upon physical handover (SIMULATED).',
        {
          payment: {
            ...cashPayment,
            isSimulated: true,
            notice: 'SIMULATED CASH SETTLEMENT (AUCA Demo)',
          },
        }
      );
    }

    // Handle MTN MoMo / Airtel Money: Instant simulated success
    const prefix = method === PAYMENT_METHODS.MTN_MOMO ? 'MOMO-RW' : 'AIRTEL-RW';
    const transactionRef = `${prefix}-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const completedPayment = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: agreedAmount,
          method,
          phoneNumber: normalizedPhone,
          transactionRef,
          status: PAYMENT_STATUSES.PAID,
          paidAt: new Date(),
          failureReason: null,
          failedAt: null,
          simulated: true,
        },
        update: {
          amount: agreedAmount,
          method,
          phoneNumber: normalizedPhone,
          transactionRef,
          status: PAYMENT_STATUSES.PAID,
          paidAt: new Date(),
          failureReason: null,
          failedAt: null,
          simulated: true,
        },
      });

      // Notify artisan of incoming payment
      await tx.notification.create({
        data: {
          userId: booking.artisanProfile.userId,
          type: NOTIFICATION_TYPES.PAYMENT_UPDATE,
          title: 'Payment Received',
          message: `Received ${agreedAmount.toLocaleString()} RWF via ${method} for booking #${booking.bookingNumber} (SIMULATED).`,
          linkUrl: `/dashboard?booking=${bookingId}`,
        },
      });

      return payment;
    });

    return successResponse(
      res,
      200,
      `Simulated ${method} payment processed successfully!`,
      {
        payment: {
          ...completedPayment,
          isSimulated: true,
          notice: 'SIMULATED PAYMENT (AUCA Class Project Demo)',
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/bookings/:id/payments/confirm-cash
 * Confirm receipt of cash payment (ARTISAN only)
 */
export const confirmCashPayment = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: { select: { userId: true } },
        client: { select: { id: true, fullName: true } },
        payment: true,
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Role check: Only the artisan assigned to this booking can confirm cash
    if (booking.artisanProfile.userId !== req.user.id) {
      return errorResponse(
        res,
        403,
        'Only the assigned artisan can confirm receipt of cash payments'
      );
    }

    // Booking status check: Booking must be COMPLETED
    if (booking.status !== BOOKING_STATUSES.COMPLETED) {
      return errorResponse(
        res,
        400,
        `Cannot confirm payment for booking with status ${booking.status}. Booking must be completed first.`
      );
    }

    // Check if already paid
    if (booking.payment && booking.payment.status === PAYMENT_STATUSES.PAID) {
      return errorResponse(res, 400, 'This payment has already been confirmed as paid');
    }

    const transactionRef = `CASH-RW-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const confirmedPayment = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: booking.agreedPrice,
          method: PAYMENT_METHODS.CASH,
          transactionRef,
          status: PAYMENT_STATUSES.PAID,
          paidAt: new Date(),
          simulated: true,
        },
        update: {
          method: PAYMENT_METHODS.CASH,
          transactionRef,
          status: PAYMENT_STATUSES.PAID,
          paidAt: new Date(),
          failureReason: null,
          failedAt: null,
          simulated: true,
        },
      });

      // Notify client that cash was confirmed
      await tx.notification.create({
        data: {
          userId: booking.clientId,
          type: NOTIFICATION_TYPES.PAYMENT_UPDATE,
          title: 'Cash Payment Confirmed',
          message: `The artisan has confirmed receipt of ${booking.agreedPrice.toLocaleString()} RWF in cash for booking #${booking.bookingNumber}.`,
          linkUrl: `/dashboard?booking=${bookingId}`,
        },
      });

      return payment;
    });

    return successResponse(
      res,
      200,
      'Cash payment receipt confirmed successfully (SIMULATED)',
      {
        payment: {
          ...confirmedPayment,
          isSimulated: true,
          notice: 'SIMULATED CASH SETTLEMENT (AUCA Demo)',
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/:id/payment
 * Get payment and receipt details for a booking
 */
export const getBookingPayment = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payment: true,
        artisanProfile: {
          include: {
            user: { select: { id: true, fullName: true, phone: true } },
            category: { select: { name: true } },
          },
        },
        client: {
          select: { id: true, fullName: true, phone: true, email: true },
        },
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isClient && !isArtisan && !isAdmin) {
      return errorResponse(res, 403, 'Unauthorized to view payment for this booking');
    }

    const canViewCounterpartPhones =
      isAdmin ||
      [
        BOOKING_STATUSES.ACCEPTED,
        BOOKING_STATUSES.IN_PROGRESS,
        BOOKING_STATUSES.COMPLETED,
      ].includes(booking.status);

    const receipt = {
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      scheduledDate: booking.scheduledDate,
      serviceDescription: booking.serviceDescription,
      jobAddress: booking.jobAddress,
      district: booking.district,
      client: {
        id: booking.client.id,
        fullName: booking.client.fullName,
        phone: canViewCounterpartPhones || isClient ? booking.client.phone : null,
        ...(!canViewCounterpartPhones && !isClient && {
          phoneNotice: 'Phone number revealed once booking is accepted.',
        }),
        email: booking.client.email,
      },
      artisan: {
        id: booking.artisanProfile.userId,
        fullName: booking.artisanProfile.user.fullName,
        phone: canViewCounterpartPhones || isArtisan ? booking.artisanProfile.user.phone : null,
        ...(!canViewCounterpartPhones && !isArtisan && {
          phoneNotice: 'Phone number revealed once booking is accepted.',
        }),
        category: booking.artisanProfile.category.name,
      },
      agreedPrice: booking.agreedPrice,
      payment: booking.payment
        ? {
            ...booking.payment,
            isSimulated: true,
            notice: 'SIMULATED TRANSACTION - AUCA Class Project Demo',
          }
        : null,
      isSimulated: true,
    };

    return successResponse(res, 200, 'Payment details retrieved', receipt);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments
 * Get user payment history (Client payments made, Artisan payments received, Admin all)
 */
export const getPaymentHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    if (status) {
      where.status = status;
    }

    if (req.user.role === ROLES.CLIENT) {
      where.booking = { clientId: req.user.id };
    } else if (req.user.role === ROLES.ARTISAN) {
      where.booking = { artisanProfile: { userId: req.user.id } };
    }
    // Admin has no filter on booking owner

    const [total, payments] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            select: {
              id: true,
              bookingNumber: true,
              serviceDescription: true,
              scheduledDate: true,
              district: true,
              client: { select: { id: true, fullName: true } },
              artisanProfile: {
                select: {
                  userId: true,
                  user: { select: { fullName: true } },
                  category: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const labeledPayments = payments.map((p) => ({
      ...p,
      isSimulated: true,
      notice: 'SIMULATED PAYMENT (AUCA Class Project Demo)',
    }));

    return successResponse(res, 200, 'Payment history retrieved', {
      payments: labeledPayments,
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
