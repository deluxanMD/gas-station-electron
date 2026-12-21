import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { useStepDraft } from '@/features/daily-shift/cashier-shift/use-step-draft';
import { EMPTY_CREDIT_TOTALS } from './constants';
import { creditTotalsSchema } from './schema';
import type {
  CreditTotalsValues,
  UseCreditTotalsFormOptions,
  UseCreditTotalsFormReturn,
} from './types';

export function useCreditTotalsForm({
  onNext,
}: UseCreditTotalsFormOptions): UseCreditTotalsFormReturn {
  const defaultValues: CreditTotalsValues =
    useCashierShiftStore.getState().drafts.creditTotals ?? EMPTY_CREDIT_TOTALS;

  const form = useForm<CreditTotalsValues>({
    resolver: zodResolver(creditTotalsSchema),
    defaultValues,
  });

  useStepDraft('creditTotals', form);

  // Nothing is checked here: the figures are checked when the shift is saved and closed.
  const handleSubmit = (event?: BaseSyntheticEvent): Promise<void> => {
    event?.preventDefault();
    onNext();
    return Promise.resolve();
  };

  return { form, handleSubmit };
}
