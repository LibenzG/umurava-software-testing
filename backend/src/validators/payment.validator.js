import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/enums.js';

export const initiatePaymentSchema = z.object({
  method: z.enum([PAYMENT_METHODS.MTN_MOMO, PAYMENT_METHODS.AIRTEL_MONEY, PAYMENT_METHODS.CASH], {
    required_error: 'Payment method is required (MTN_MOMO, AIRTEL_MONEY, or CASH)',
  }),
  phoneNumber: z.string().optional(),
  simulateFailure: z.boolean().optional().default(false),
});

export const confirmCashPaymentSchema = z.object({
  notes: z.string().max(255).optional(),
});
