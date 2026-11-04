import prisma from '../config/prisma.js';
import { errorResponse, successResponse } from '../utils/response.js';
import { BOOKING_STATUSES, NOTIFICATION_TYPES, ROLES } from '../constants/enums.js';

// Simple in-memory rate limiter for messaging (1 message per second per user)
const userLastMessageTime = new Map();

/**
 * Sanitize text to prevent Cross-Site Scripting (XSS)
 */
const sanitizeHtml = (str) => {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * GET /api/bookings/:id/messages
 * Retrieve messages for a booking (participants or admin)
 */
export const getBookingMessages = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: {
          select: { userId: true, user: { select: { fullName: true, avatarUrl: true } } },
        },
        client: {
          select: { id: true, fullName: true, avatarUrl: true },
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
      return errorResponse(res, 403, 'You are not authorized to view messages for this booking');
    }

    // Chat is only open for ACCEPTED, IN_PROGRESS, or COMPLETED bookings
    const openStatuses = [
      BOOKING_STATUSES.ACCEPTED,
      BOOKING_STATUSES.IN_PROGRESS,
      BOOKING_STATUSES.COMPLETED,
    ];

    if (!openStatuses.includes(booking.status)) {
      return errorResponse(
        res,
        400,
        `Chat is only available for accepted, in-progress, or completed bookings. Current status is ${booking.status}.`
      );
    }

    // Chat is read-only after COMPLETED or CANCELLED
    const isReadOnly =
      booking.status === BOOKING_STATUSES.COMPLETED ||
      booking.status === BOOKING_STATUSES.CANCELLED ||
      isAdmin;

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { bookingId } }),
      prisma.message.findMany({
        where: { bookingId },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'asc' }, // Oldest first
        include: {
          sender: {
            select: { id: true, fullName: true, avatarUrl: true, role: true },
          },
        },
      }),
    ]);

    return successResponse(
      res,
      200,
      'Messages retrieved successfully',
      {
        messages,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
        chatMetadata: {
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          bookingStatus: booking.status,
          isReadOnly,
          client: booking.client,
          artisan: {
            id: booking.artisanProfile.userId,
            fullName: booking.artisanProfile.user.fullName,
            avatarUrl: booking.artisanProfile.user.avatarUrl,
          },
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/bookings/:id/messages
 * Send a message within a booking
 */
export const sendMessage = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;
    const { content } = req.body;

    // Rate limiting: 1 message per 500ms
    const now = Date.now();
    const lastTime = userLastMessageTime.get(req.user.id) || 0;
    if (now - lastTime < 500) {
      return errorResponse(res, 429, 'You are sending messages too quickly. Please wait a moment.');
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: {
          select: { userId: true },
        },
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Admin has read-only access
    if (req.user.role === ROLES.ADMIN) {
      return errorResponse(res, 403, 'Admins have read-only access to booking chat');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;

    if (!isClient && !isArtisan) {
      return errorResponse(res, 403, 'You are not a participant in this booking');
    }

    // Chat is read-only after COMPLETED or CANCELLED
    if (
      booking.status === BOOKING_STATUSES.COMPLETED ||
      booking.status === BOOKING_STATUSES.CANCELLED
    ) {
      return errorResponse(
        res,
        400,
        `Chat is read-only because this booking is ${booking.status.toLowerCase()}.`
      );
    }

    // Chat is only open for ACCEPTED or IN_PROGRESS
    if (
      booking.status !== BOOKING_STATUSES.ACCEPTED &&
      booking.status !== BOOKING_STATUSES.IN_PROGRESS
    ) {
      return errorResponse(
        res,
        400,
        `Chat opens only when the booking has been accepted by the artisan. Current status is ${booking.status}.`
      );
    }

    // Determine recipient
    const receiverId = isClient ? booking.artisanProfile.userId : booking.clientId;

    // Sanitize content against XSS
    const sanitizedContent = sanitizeHtml(content.trim());

    // Save message and create notification if none unread exists
    const message = await prisma.$transaction(async (tx) => {
      const newMsg = await tx.message.create({
        data: {
          bookingId,
          senderId: req.user.id,
          receiverId,
          content: sanitizedContent,
          isRead: false,
        },
        include: {
          sender: {
            select: { id: true, fullName: true, avatarUrl: true, role: true },
          },
        },
      });

      // One unread notification per booking until read (prevents notification spam)
      const existingUnread = await tx.notification.findFirst({
        where: {
          userId: receiverId,
          type: NOTIFICATION_TYPES.NEW_MESSAGE,
          linkUrl: `/dashboard?booking=${bookingId}`,
          isRead: false,
        },
      });

      if (!existingUnread) {
        await tx.notification.create({
          data: {
            userId: receiverId,
            type: NOTIFICATION_TYPES.NEW_MESSAGE,
            title: `New Message from ${req.user.fullName}`,
            message: `You have new messages on booking #${booking.bookingNumber}.`,
            linkUrl: `/dashboard?booking=${bookingId}`,
          },
        });
      }

      return newMsg;
    });

    userLastMessageTime.set(req.user.id, Date.now());

    return successResponse(res, 201, 'Message sent successfully', message);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/bookings/:id/messages/read
 * Mark unread messages in this booking as read
 */
export const markMessagesAsRead = async (req, res, next) => {
  try {
    const { id: bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        artisanProfile: { select: { userId: true } },
      },
    });

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    const isClient = booking.clientId === req.user.id;
    const isArtisan = booking.artisanProfile.userId === req.user.id;

    if (!isClient && !isArtisan && req.user.role !== ROLES.ADMIN) {
      return errorResponse(res, 403, 'Unauthorized access to booking messages');
    }

    // Mark all received messages as read
    const updateResult = await prisma.message.updateMany({
      where: {
        bookingId,
        receiverId: req.user.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    // Mark corresponding unread notifications as read
    await prisma.notification.updateMany({
      where: {
        userId: req.user.id,
        type: NOTIFICATION_TYPES.NEW_MESSAGE,
        linkUrl: `/dashboard?booking=${bookingId}`,
        isRead: false,
      },
      data: { isRead: true },
    });

    return successResponse(res, 200, 'Messages marked as read', {
      markedCount: updateResult.count,
    });
  } catch (error) {
    next(error);
  }
};
