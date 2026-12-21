import { useEffect, useRef } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

/**
 * Keeps what is typed in a step, as typed and unchecked, so no step ever blocks the person moving through the flow.
 * Once the final check has found something to fix (`showErrors`), the step shows what is wrong in it.
 */
export function useFormDraft<V extends FieldValues>(
  form: UseFormReturn<V>,
  save: (values: V) => void,
  showErrors: boolean,
): void {
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    const subscription = form.watch(() => saveRef.current(form.getValues()));
    return () => subscription.unsubscribe();
  }, [form]);

  useEffect(() => {
    if (showErrors) void form.trigger();
  }, [showErrors, form]);
}
