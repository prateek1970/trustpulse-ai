import { z } from 'zod';

export const reportDisputeSchema = z.object({
  orderId: z.string().min(1, 'orderId or transactionId is required'),
  reasonCode: z.enum([
    'UNAUTHORIZED_TRANSACTION',
    'DUPLICATE_CHARGE',
    'PAID_BY_OTHER_MEANS',
    'MERCHANT_FRAUD',
    'GOODS_NOT_RECEIVED',
    'INCORRECT_AMOUNT'
  ]),
  claimedAmount: z.number().positive('Claimed amount must be greater than zero'),
  customerStatement: z.string().optional().default('Filed via TrustPulse Portal'),
  voiceSessionId: z.string().nullable().optional()
});

export const investigateDisputeSchema = z.object({
  disputeId: z.string().min(1, 'disputeId is required')
});

export type ReportDisputeInput = z.infer<typeof reportDisputeSchema>;
export type InvestigateDisputeInput = z.infer<typeof investigateDisputeSchema>;
