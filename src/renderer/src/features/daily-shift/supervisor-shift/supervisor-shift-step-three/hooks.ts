import { zodResolver } from '@hookform/resolvers/zod';
import type { FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { EMPTY_FUEL_DIPS } from './constants';
import { fuelDipsSchema } from './schema';
import type {
  FuelDipsValues,
  UseFuelDipsFormOptions,
  UseFuelDipsFormReturn,
} from './types';

export function useFuelDipsForm({
  onNext,
}: UseFuelDipsFormOptions): UseFuelDipsFormReturn {
  const defaultValues: FuelDipsValues =
    useSupervisorShiftStore.getState().drafts.fuelDips ?? EMPTY_FUEL_DIPS;
  const setDraft = useSupervisorShiftStore((s) => s.setDraft);
  const showErrors = useSupervisorShiftStore((s) => s.showErrors);

  const form = useForm<FuelDipsValues>({
    resolver: zodResolver(fuelDipsSchema),
    defaultValues,
  });

  useFormDraft(form, (values) => setDraft('fuelDips', values), showErrors);

  // Nothing is checked here: the dips are checked when the day is finished.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return { form, handleSubmit };
}
