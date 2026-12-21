import type { ScratchTicketsData } from '@/features/daily-shift/manager-shift/types';
import { SCRATCH_DENOMINATIONS } from './constants';
import type { ScratchTicketCalculation, ScratchTicketsValues } from './types';

function toCount(value: string): number | null {
  const trimmed = value.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

// Sold = Open + Activations - Close; Amount = Sold x ticket price.
export function calculateRow(
  row: ScratchTicketsValues['rows'][number],
  denomination: number,
): ScratchTicketCalculation {
  const open = toCount(row.open);
  const close = toCount(row.close);
  const activations = toCount(row.activations);
  if (open === null || close === null || activations === null) {
    return { soldCount: 0, amountCents: 0 };
  }
  const soldCount = open + activations - close;
  return { soldCount, amountCents: soldCount * denomination * 100 };
}

// What the typed counts add up to. Works on unchecked text (a count that is not a number counts as 0), so the
// reconciliation can show figures before the final check.
export function buildScratchTickets(
  values: ScratchTicketsValues,
): ScratchTicketsData {
  const rows = values.rows.map((row, index) => {
    const denomination = SCRATCH_DENOMINATIONS[index];
    const { soldCount, amountCents } = calculateRow(row, denomination);
    return {
      denomination,
      openCount: toCount(row.open) ?? 0,
      closeCount: toCount(row.close) ?? 0,
      activationsCount: toCount(row.activations) ?? 0,
      soldCount,
      amountCents,
    };
  });
  return {
    shiftNumber: Number(values.shiftNumber) || 0,
    rows,
    totalAmountCents: rows.reduce((sum, row) => sum + row.amountCents, 0),
  };
}
