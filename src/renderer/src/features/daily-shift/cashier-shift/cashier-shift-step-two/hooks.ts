import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { useSaveShift } from '@/features/daily-shift/cashier-shift/use-save-shift';
import { useStepDraft } from '@/features/daily-shift/cashier-shift/use-step-draft';
import { EMPTY_FUEL } from './constants';
import { fuelSchema } from './schema';
import type {
  FuelValues,
  UseFuelEntryFormOptions,
  UseFuelEntryFormReturn,
} from './types';

export function useFuelEntryForm({
  onNext,
}: UseFuelEntryFormOptions): UseFuelEntryFormReturn {
  const defaultValues: FuelValues =
    useCashierShiftStore.getState().drafts.fuel ?? EMPTY_FUEL;

  const form = useForm<FuelValues>({
    resolver: zodResolver(fuelSchema),
    defaultValues,
  });

  const { flush, stop } = useStepDraft('fuel', form);

  // The last step: Save and Close checks all the forms together, not only this one.
  const { handleSubmit, problems, saveError } = useSaveShift({
    flush,
    stop,
    onDone: onNext,
  });

  return { form, handleSubmit, problems, saveError };
}
