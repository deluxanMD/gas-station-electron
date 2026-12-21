import { zodResolver } from '@hookform/resolvers/zod';
import type { FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { EMPTY_FUEL_DELIVERY } from './constants';
import { fuelDeliverySchema } from './schema';
import type {
  FuelDeliveryValues,
  UseFuelDeliveryFormOptions,
  UseFuelDeliveryFormReturn,
} from './types';

export function useFuelDeliveryForm({
  onNext,
}: UseFuelDeliveryFormOptions): UseFuelDeliveryFormReturn {
  const defaultValues: FuelDeliveryValues =
    useSupervisorShiftStore.getState().drafts.fuelDelivery ??
    EMPTY_FUEL_DELIVERY;
  const setDraft = useSupervisorShiftStore((s) => s.setDraft);
  const showErrors = useSupervisorShiftStore((s) => s.showErrors);

  const form = useForm<FuelDeliveryValues>({
    resolver: zodResolver(fuelDeliverySchema),
    defaultValues,
  });

  useFormDraft(form, (values) => setDraft('fuelDelivery', values), showErrors);

  // Nothing is checked here: a delivery is optional, and what is entered is checked when the day is finished.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return { form, handleSubmit };
}
