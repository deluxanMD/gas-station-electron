import { z } from 'zod';
import { isValidAmount, parseAmountToCents } from '@/lib/money';

// Volumes and sales both use two-decimal fixed point, like money amounts.
const decimal = z
  .string()
  .trim()
  .min(1, 'Required')
  .refine(isValidAmount, 'Enter a number like 1250.50');

// Adds an issue at `path` when `parts` does not sum to `total`; skipped while either side is still invalid.
function checkSum(
  ctx: z.RefinementCtx,
  parts: string[],
  total: string,
  path: string,
  message: string,
): void {
  if (!parts.every(isValidAmount) || !isValidAmount(total)) return;
  const sum = parts.reduce((s, v) => s + parseAmountToCents(v), 0);
  if (sum === parseAmountToCents(total.trim())) return;
  ctx.addIssue({ code: 'custom', path: [path], message });
}

export const fuelSchema = z
  .object({
    grades: z.array(z.object({ volume: decimal, total: decimal })),
    totalVolume: decimal,
    totalSales: decimal,
  })
  .superRefine((values, ctx) => {
    checkSum(
      ctx,
      values.grades.map((grade) => grade.volume.trim()),
      values.totalVolume.trim(),
      'totalVolume',
      'Total Volume does not equal the sum of the grade volumes. Please recheck.',
    );
    checkSum(
      ctx,
      values.grades.map((grade) => grade.total.trim()),
      values.totalSales.trim(),
      'totalSales',
      'Total Sales does not equal the sum of the grade totals. Please recheck.',
    );
  });
