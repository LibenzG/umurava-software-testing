import { z } from 'zod';
import { isValidRwandaDistrict } from '../constants/districts.js';
import { BOOKING_STATUSES } from '../constants/enums.js';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createBookingSchema = z.object({
  artisanProfileId: z
    .string({ required_error: 'artisanProfileId is required' })
    .uuid('Invalid artisanProfileId UUID format'),
  scheduledDate: z
    .string({ required_error: 'scheduledDate is required (YYYY-MM-DD)' })
    .regex(dateRegex, 'scheduledDate must be in YYYY-MM-DD format'),
  startTime: z
    .string({ required_error: 'startTime is required (HH:mm)' })
    .regex(timeRegex, 'startTime must be in HH:mm 24-hour format'),
  endTime: z
    .string({ required_error: 'endTime is required (HH:mm)' })
    .regex(timeRegex, 'endTime must be in HH:mm 24-hour format'),
  // Support both jobDescription and serviceDescription
  jobDescription: z.string().min(5, 'Job description must be at least 5 characters').optional(),
  serviceDescription: z.string().min(5, 'Service description must be at least 5 characters').optional(),
  // Support both address and jobAddress
  address: z.string().min(3, 'Address must be at least 3 characters').optional(),
  jobAddress: z.string().min(3, 'Job address must be at least 3 characters').optional(),
  district: z
    .string({ required_error: 'district is required' })
    .refine((val) => isValidRwandaDistrict(val), {
      message: 'District must be one of the 30 recognized Rwandan administrative districts',
    }),
  sector: z.string().optional(),
}).refine((data) => data.jobDescription || data.serviceDescription, {
  message: 'Job description is required',
  path: ['jobDescription'],
}).refine((data) => data.address || data.jobAddress, {
  message: 'Address is required',
  path: ['address'],
}).refine((data) => data.startTime < data.endTime, {
  message: 'startTime must be earlier than endTime',
  path: ['startTime'],
});

export const updateBookingStatusSchema = z.object({
  status: z.enum([
    BOOKING_STATUSES.ACCEPTED,
    BOOKING_STATUSES.DECLINED,
    BOOKING_STATUSES.IN_PROGRESS,
    BOOKING_STATUSES.COMPLETED,
    BOOKING_STATUSES.CANCELLED,
  ], {
    required_error: 'status is required',
    invalid_type_error: 'Invalid booking status',
  }),
  reason: z.string().max(500, 'Reason cannot exceed 500 characters').optional(),
  cancellationReason: z.string().max(500, 'Reason cannot exceed 500 characters').optional(),
  declinedReason: z.string().max(500, 'Reason cannot exceed 500 characters').optional(),
});

export const bookingFilterSchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const availabilityQuerySchema = z.object({
  date: z
    .string({ required_error: 'date query parameter is required (YYYY-MM-DD)' })
    .regex(dateRegex, 'date must be in YYYY-MM-DD format'),
});

export const updateWeeklySlotsSchema = z.object({
  slots: z.array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      startTime: z.string().regex(timeRegex, 'startTime must be HH:mm'),
      endTime: z.string().regex(timeRegex, 'endTime must be HH:mm'),
      isAvailable: z.boolean().default(true),
    }).refine((slot) => slot.startTime < slot.endTime, {
      message: 'startTime must be earlier than endTime',
    })
  ).min(1, 'At least one slot must be provided'),
});

export const createDateExclusionSchema = z.object({
  date: z
    .string({ required_error: 'date is required (YYYY-MM-DD)' })
    .regex(dateRegex, 'date must be in YYYY-MM-DD format'),
  reason: z.string().max(255).optional(),
});
