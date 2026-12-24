import { z } from 'zod';
import { isValidAmount } from '@/lib/money';

// A slip may not be available, so every cell is optional; blank counts as 0.
const cell = z
  .string()
  .trim()
  .refine((v) => v === '' || isValidAmount(v), 'Enter an amount like 125.50');

// `days` is keyed by date, so a figure stays with its day when the day-end date changes.
const slipRow = z.object({ dayEnd: cell, days: z.record(z.string(), cell) });

export const lottoReportsSchema = z.object({
  // As a datetime-local input gives it; the next report counts its days from here.
  dayEndAt: z.string().min(1, 'Enter the Last OLG Report Date & Time'),
  rows: z.object({
    onlineNetSales: slipRow,
    onlineCashRedem: slipRow,
    sportsProline: slipRow,
    sportsPools: slipRow,
    sportsVoids: slipRow,
    sportsCashRedem: slipRow,
    instantCashRedem: slipRow,
    giftSales: slipRow,
    giftVoids: slipRow,
    giftCashOut: slipRow,
    decliningBalance: slipRow,
    declinedOffer: slipRow,
    netPromotion: slipRow,
    freeOnline: slipRow,
    freeInstant: slipRow,
    activations: slipRow,
  }),
});
