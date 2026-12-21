import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { useStepDraft } from '@/features/daily-shift/cashier-shift/use-step-draft';
import { useOpenShift } from '@/features/shift/hooks';
import { EMPTY_DAILY_SUMMARY } from './constants';
import { createDailySummarySchema } from './schema';
import type {
  DailySummaryValues,
  UseDailySummaryFormOptions,
  UseDailySummaryFormReturn,
} from './types';

export function useDailySummaryForm({
  onNext,
}: UseDailySummaryFormOptions): UseDailySummaryFormReturn {
  const shift = useOpenShift();
  // The server's id, once known; a shift started offline has none yet, so the cashier enters it.
  const defaultShiftNumber =
    (shift?.id ?? null) === null ? '' : String(shift?.id);
  const defaultValues: DailySummaryValues = useCashierShiftStore.getState()
    .drafts.dailySummary ?? {
    ...EMPTY_DAILY_SUMMARY,
    shiftNumber: defaultShiftNumber,
  };

  const form = useForm<DailySummaryValues>({
    resolver: zodResolver(createDailySummarySchema(defaultShiftNumber)),
    defaultValues,
  });

  const shiftNumber = useWatch({ control: form.control, name: 'shiftNumber' });
  const needsChangeReason =
    defaultShiftNumber !== '' && shiftNumber.trim() !== defaultShiftNumber;

  useStepDraft('dailySummary', form);

  // Nothing is checked here: the figures are checked when the shift is saved and closed.
  const handleSubmit = (event?: BaseSyntheticEvent): Promise<void> => {
    event?.preventDefault();
    onNext();
    return Promise.resolve();
  };

  return { form, handleSubmit, needsChangeReason };
}
