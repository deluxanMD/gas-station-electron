import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { fetchLatestScratchTickets } from './api';
import { calculateRow } from './calculate';
import { EMPTY_SCRATCH_TICKETS, SCRATCH_DENOMINATIONS } from './constants';
import { scratchTicketsSchema } from './schema';
import type {
  ScratchTicketsValues,
  UseScratchTicketsFormOptions,
  UseScratchTicketsFormReturn,
} from './types';

export function useScratchTicketsForm({
  onNext,
}: UseScratchTicketsFormOptions): UseScratchTicketsFormReturn {
  const setDraft = useManagerShiftStore((s) => s.setDraft);
  const showErrors = useManagerShiftStore((s) => s.showErrors);
  // Open is only prefilled for a fresh form, not over what was typed before.
  const [saved] = useState(
    () => useManagerShiftStore.getState().drafts.scratchTickets,
  );

  const form = useForm<ScratchTicketsValues>({
    resolver: zodResolver(scratchTicketsSchema),
    defaultValues: saved ?? EMPTY_SCRATCH_TICKETS,
  });

  useFormDraft(
    form,
    (values) => setDraft('scratchTickets', values),
    showErrors,
  );

  // Open is the previous report's Close. A failed lookup leaves the zeros (still editable) rather than blocking.
  const hasSaved = saved !== null;
  useEffect(() => {
    if (hasSaved) return;
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const latest = await fetchLatestScratchTickets();
        if (cancelled || !latest) return;
        for (const [index, denomination] of SCRATCH_DENOMINATIONS.entries()) {
          const line = latest.lines.find(
            (l) => l.denomination === denomination,
          );
          const name = `rows.${index}.open` as const;
          if (line && form.getValues(name) === '0') {
            form.setValue(name, String(line.closeCount));
          }
        }
      } catch {
        // Keep the zeros; the manager can still type the counts.
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [form, hasSaved]);

  const rows = useWatch({ control: form.control, name: 'rows' });
  const calculations = rows.map((row, index) =>
    calculateRow(row, SCRATCH_DENOMINATIONS[index]),
  );
  const totalAmountCents = calculations.reduce(
    (sum, { amountCents }) => sum + amountCents,
    0,
  );

  // Nothing is checked here: the counts are checked when the day is posted.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return { form, handleSubmit, calculations, totalAmountCents };
}
