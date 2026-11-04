import { z } from 'zod';
import { VERIFICATION_STATUSES, ROLES } from '../constants/enums.js';

export const verifyArtisanSchema = z
  .object({
    status: z.enum([VERIFICATION_STATUSES.APPROVED, VERIFICATION_STATUSES.REJECTED], {
      required_error: 'Status must be APPROVED or REJECTED',
    }),
    notes: z.string().trim().max(500).optional(),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === VERIFICATION_STATUSES.REJECTED) {
      if (!data.rejectionReason || data.rejectionReason.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'A rejection reason of at least 5 characters is required when rejecting an artisan',
          path: ['rejectionReason'],
        });
      }
    }
  });

export const verifyCertificateSchema = z
  .object({
    status: z.enum([VERIFICATION_STATUSES.APPROVED, VERIFICATION_STATUSES.REJECTED], {
      required_error: 'Status must be APPROVED or REJECTED',
    }),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === VERIFICATION_STATUSES.REJECTED) {
      if (!data.rejectionReason || data.rejectionReason.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'A rejection reason of at least 5 characters is required when rejecting a certificate',
          path: ['rejectionReason'],
        });
      }
    }
  });

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean flag is required' }),
});

export const getUsersQuerySchema = z.object({
  search: z.string().optional(),
  role: z.enum([ROLES.CLIENT, ROLES.ARTISAN, ROLES.ADMIN]).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const getArtisansQuerySchema = z.object({
  status: z.enum([VERIFICATION_STATUSES.PENDING, VERIFICATION_STATUSES.APPROVED, VERIFICATION_STATUSES.REJECTED]).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
