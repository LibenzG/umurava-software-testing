import { z } from 'zod';

export const createReviewSchema = z.object({
  rating: z
    .number({ required_error: 'Rating is required' })
    .int('Rating must be an integer')
    .min(1, 'Rating must be at least 1 star')
    .max(5, 'Rating cannot exceed 5 stars'),
  comment: z
    .string({ required_error: 'Review comment is required' })
    .trim()
    .min(5, 'Review comment must be at least 5 characters')
    .max(500, 'Review comment cannot exceed 500 characters'),
});

export const replyReviewSchema = z.object({
  reply: z
    .string({ required_error: 'Reply text is required' })
    .trim()
    .min(3, 'Reply must be at least 3 characters')
    .max(500, 'Reply cannot exceed 500 characters'),
});

export const hideReviewSchema = z.object({
  isHidden: z.boolean({ required_error: 'isHidden boolean flag is required' }),
  reason: z.string().trim().max(255).optional(),
});

export const getArtisanReviewsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(50).optional().default(10),
});
