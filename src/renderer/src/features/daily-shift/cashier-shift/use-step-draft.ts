import { useEffect, useRef } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useCashierShiftStore } from './cashier-shift-store';
import type { StepDrafts } from './types';

/**
 * Keeps what the cashier typed in a step, as typed and unchecked, whenever they leave it (Next, Back or exit), so no
 * step ever blocks them. Once Save and Close has found something to fix, the step shows what is wrong in it.
 * `flush()` keeps it at once; `stop()` ends the keeping, for when the shift has just been saved and its drafts must stay empty.
 */
export function useStepDraft<K extends keyof StepDrafts>(
  key: K,
  form: UseFormReturn<NonNullable<StepDrafts[K]> & FieldValues>,
): { stop: () => void; flush: () => void } {
  const setDraft = useCashierShiftStore((s) => s.setDraft);
  const showErrors = useCashierShiftStore((s) => s.showErrors);
  const stopped = useRef(false);

  useEffect(() => {
    // Leaving the step also keeps whatever was typed.
    const unsubscribe = (): void => {
      if (!stopped.current) setDraft(key, form.getValues() as StepDrafts[K]);
    };
    return unsubscribe;
  }, [form, key, setDraft]);

  useEffect(() => {
    if (showErrors) void form.trigger();
  }, [showErrors, form]);

  return {
    stop: () => {
      stopped.current = true;
    },
    // Keeps what is typed now, for a check that needs this step's figures before the step is left.
    flush: () => setDraft(key, form.getValues() as StepDrafts[K]),
  };
}
