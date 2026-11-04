import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string({ required_error: 'Category name is required' }).trim().min(2, 'Name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must be alphanumeric with hyphens only')
    .optional(),
  description: z.string().trim().optional(),
  icon: z.string().trim().optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().optional(),
  icon: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});
