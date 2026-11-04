import { z } from 'zod';
import { isValidRwandaPhone, normalizeRwandaPhone } from '../utils/phone.js';
import { isValidRwandaDistrict } from '../constants/districts.js';
import { ROLES, PRICE_TYPES } from '../constants/enums.js';

/**
 * Registration Validation Schema
 * Only CLIENT and ARTISAN roles can be created through public registration.
 * ADMIN accounts can never be created via public endpoints.
 */
export const registerSchema = z
  .object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address format')
      .trim()
      .toLowerCase(),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters long')
      .regex(
        /^(?=.*[A-Za-z])(?=.*\d).{8,}$/,
        'Password must contain at least one letter and one number'
      ),
    fullName: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters long'),
    phone: z
      .string({ required_error: 'Phone number is required' })
      .refine(
        (val) => isValidRwandaPhone(val),
        'Invalid Rwandan phone number. Format should be +2507XXXXXXXX or 07XXXXXXXX'
      )
      .transform((val) => normalizeRwandaPhone(val)),
    role: z.enum([ROLES.CLIENT, ROLES.ARTISAN], {
      errorMap: () => ({
        message: 'Registration role must be either CLIENT or ARTISAN',
      }),
    }),

    // Artisan Profile Fields (Conditional)
    categoryId: z.string().uuid('Category ID must be a valid UUID').optional(),
    district: z
      .string()
      .optional()
      .refine(
        (val) => !val || isValidRwandaDistrict(val),
        'District must be one of Rwanda’s 30 official districts'
      ),
    sector: z.string().trim().min(2, 'Sector must be at least 2 characters').optional(),
    address: z.string().trim().optional(),
    bio: z.string().trim().optional(),
    yearsOfExperience: z.coerce
      .number()
      .int()
      .min(0, 'Years of experience cannot be negative')
      .optional()
      .default(0),
    priceType: z.enum([PRICE_TYPES.HOURLY, PRICE_TYPES.FIXED]).optional().default(PRICE_TYPES.HOURLY),
    startingPrice: z.coerce
      .number()
      .int()
      .min(0, 'Starting price in RWF must be a non-negative integer')
      .optional()
      .default(0),
    nationalIdNumber: z
      .string()
      .trim()
      .regex(/^\d{16}$/, 'National ID must be exactly 16 digits')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    // If registering as an artisan, enforce trade and location fields
    if (data.role === ROLES.ARTISAN) {
      if (!data.categoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Category is required for artisan registration',
          path: ['categoryId'],
        });
      }
      if (!data.district) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'District is required for artisan registration',
          path: ['district'],
        });
      }
      if (!data.sector) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sector is required for artisan registration',
          path: ['sector'],
        });
      }
      if (data.startingPrice === undefined || data.startingPrice < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Valid starting price in RWF is required',
          path: ['startingPrice'],
        });
      }
    }
  });

/**
 * Login Validation Schema
 */
export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email or phone number is required' })
    .trim()
    .min(1, 'Email or phone number cannot be empty'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password cannot be empty'),
});

/**
 * Profile Update Schema
 */
export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').optional(),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || isValidRwandaPhone(val), 'Invalid Rwandan phone number')
    .transform((val) => (val ? normalizeRwandaPhone(val) : undefined)),
  avatarUrl: z.string().url('Avatar URL must be a valid URL').optional().or(z.literal('')),

  // Artisan-specific updates
  bio: z.string().trim().optional(),
  yearsOfExperience: z.coerce.number().int().min(0).optional(),
  district: z
    .string()
    .optional()
    .refine(
      (val) => !val || isValidRwandaDistrict(val),
      'District must be one of Rwanda’s 30 official districts'
    ),
  sector: z.string().trim().min(2).optional(),
  address: z.string().trim().optional(),
  priceType: z.enum([PRICE_TYPES.HOURLY, PRICE_TYPES.FIXED]).optional(),
  startingPrice: z.coerce.number().int().min(0).optional(),
  nationalIdNumber: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'National ID must be exactly 16 digits')
    .optional()
    .or(z.literal('')),
});

/**
 * Password Change Schema
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string({ required_error: 'Current password is required' }).min(1),
  newPassword: z
    .string({ required_error: 'New password is required' })
    .min(8, 'New password must be at least 8 characters long')
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/,
      'New password must contain at least one letter and one number'
    ),
});
