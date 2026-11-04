import { z } from 'zod';
import { isValidRwandaDistrict } from '../constants/districts.js';
import { PRICE_TYPES } from '../constants/enums.js';

/**
 * Public Artisan Search Query Filters
 * GET /api/artisans
 */
export const artisanFilterSchema = z.object({
  category: z.string().trim().optional(),
  district: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || isValidRwandaDistrict(val),
      'District must be one of Rwanda’s 30 official districts'
    ),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  search: z.string().trim().optional(),
  availableDate: z.string().trim().optional(),
  sortBy: z
    .enum(['rating', 'price_asc', 'price_desc', 'experience', 'newest'])
    .optional()
    .default('rating'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

/**
 * Artisan Self Profile Update
 * PATCH /api/artisans/me
 */
export const updateArtisanProfileSchema = z.object({
  bio: z.string().trim().optional(),
  yearsOfExperience: z.coerce.number().int().min(0).max(50).optional(),
  district: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || isValidRwandaDistrict(val),
      'District must be one of Rwanda’s 30 official districts'
    ),
  sector: z.string().trim().min(2, 'Sector must be at least 2 characters').optional(),
  address: z.string().trim().optional(),
  priceType: z.enum([PRICE_TYPES.HOURLY, PRICE_TYPES.FIXED]).optional(),
  startingPrice: z.coerce.number().int().min(0).optional(),
  categoryId: z.string().uuid('Invalid category ID').optional(),
  nationalIdNumber: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'National ID must be exactly 16 digits')
    .optional(),
});

/**
 * Certificate Upload Metadata
 * POST /api/artisans/me/certificates
 */
export const certificateUploadSchema = z.object({
  title: z.string({ required_error: 'Certificate title is required' }).trim().min(2),
  issuingOrg: z.string().trim().optional(),
  issueYear: z.coerce.number().int().min(1970).max(new Date().getFullYear()).optional(),
});
