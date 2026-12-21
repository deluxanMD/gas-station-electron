import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { useStepDraft } from '@/features/daily-shift/cashier-shift/use-step-draft';
import { isValidAmount, parseAmountToCents } from '@/lib/money';
import { EMPTY_CASH_CLOSE } from './constants';
import { cashCloseSchema } from './schema';
import type {
  CashCloseValues,
  UseCashCloseFormOptions,
  UseCashCloseFormReturn,
} from './types';

function toCents(value: string): number {
  const trimmed = value.trim();
  return isValidAmount(trimmed) ? parseAmountToCents(trimmed) : 0;
}

export function useCashCloseForm({
  onNext,
}: UseCashCloseFormOptions): UseCashCloseFormReturn {
  const creditTotalsDraft = useCashierShiftStore((s) => s.drafts.creditTotals);

  const defaultValues: CashCloseValues =
    useCashierShiftStore.getState().drafts.cashClose ?? EMPTY_CASH_CLOSE;

  const form = useForm<CashCloseValues>({
    resolver: zodResolver(cashCloseSchema),
    defaultValues,
  });

  const payouts = useWatch({ control: form.control, name: 'payouts' });
  const totalPos = useWatch({ control: form.control, name: 'totalPos' });

  const totalPayoutsCents = payouts.reduce(
    (sum, row) => sum + toCents(row.amount),
    0,
  );

  useStepDraft('cashClose', form);

  // Compared with the Credit Totals as typed in step 1, whether or not they have been checked yet.
  const posIsEntered = isValidAmount(totalPos.trim());
  const posMismatch =
    posIsEntered &&
    creditTotalsDraft !== null &&
    isValidAmount(creditTotalsDraft.creditHost.trim()) &&
    isValidAmount(creditTotalsDraft.creditTerminal.trim()) &&
    (toCents(totalPos) !== toCents(creditTotalsDraft.creditHost) ||
      toCents(totalPos) !== toCents(creditTotalsDraft.creditTerminal));

  // Nothing is checked here: the figures are checked when the shift is saved and closed.
  const handleSubmit = (event?: BaseSyntheticEvent): Promise<void> => {
    event?.preventDefault();
    onNext();
    return Promise.resolve();
  };

  return { form, handleSubmit, totalPayoutsCents, posMismatch };
}
