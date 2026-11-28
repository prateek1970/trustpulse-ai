import { z } from 'zod';

export const createOrderSchema = z.object({
  amount: z.union([
    z.number().positive('Amount must be greater than zero'),
    z.string().refine(v => !isNaN(parseFloat(v)) && parseFloat(v) > 0, 'Amount must be greater than zero').transform(v => parseFloat(v))
  ]),
  orderId: z.string().optional(),
  merchantName: z.string().min(1, 'Merchant name is required').optional().default('TrustPulse Merchant Demo'),
  customerId: z.string().optional(),
  paymentMode: z.string().optional().default('UPI')
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1, 'orderId is required')
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
