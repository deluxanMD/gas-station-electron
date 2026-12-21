import { z } from 'zod';
import { isValidAmount, isValidSignedAmount } from '@/lib/money';
import { PAYOUT_TYPE_VALUES } from './constants';

const amount = z
  .string()
  .trim()
  .min(1, 'Required')
  .refine(isValidAmount, 'Enter an amount like 125.50');

// Cash on Hand can be negative, e.g. when the till is short.
const signedAmount = z
  .string()
  .trim()
  .min(1, 'Required')
  .refine(isValidSignedAmount, 'Enter an amount like 125.50 or -5.00');

// Any cell of a payout row may be left blank; a filled-in amount still has to look like one.
const payoutRow = z
  .object({
    description: z.string().trim(),
    type: z.union([z.literal(''), z.enum(PAYOUT_TYPE_VALUES)]),
    amount: z.string().trim(),
  })
  .superRefine((row, ctx) => {
    if (row.amount !== '' && !isValidAmount(row.amount)) {
      ctx.addIssue({
        code: 'custom',
        path: ['amount'],
        message: 'Enter an amount like 125.50',
      });
    }
  });

export const cashCloseSchema = z.object({
  totalPos: amount,
  payouts: z.array(payoutRow),
  lottoWinner: amount,
  giftCertificates: amount,
  redemptions: amount,
  safedrops: amount,
  cashOnHand: signedAmount,
});
