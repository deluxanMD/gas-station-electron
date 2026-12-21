import { useState, type BaseSyntheticEvent } from 'react';
import {
  buildSubmission,
  buildWrites,
} from '@/features/daily-shift/cashier-shift/api';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { checkShift } from '@/features/daily-shift/cashier-shift/validate';
import type { StepProblem } from '@/features/daily-shift/cashier-shift/validate';
import { useOpenShift } from '@/features/shift/hooks';
import { finishShift } from '@/features/shift/local';

interface UseSaveShiftOptions {
  // Keeps what is typed in the step Save and Close is pressed in, before everything is checked.
  flush: () => void;
  // Ends the keeping of that step's figures once the shift is saved.
  stop: () => void;
  onDone: () => void;
}

interface UseSaveShiftReturn {
  handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  // Every step Save and Close found something to fix in.
  problems: StepProblem[];
  saveError: string | null;
}

/**
 * Save and Close for the cashier's shift: checks all the forms together, lists every step that needs fixing, and only
 * when all are right saves the shift on this device (it is sent to the server when it can be reached).
 */
export function useSaveShift({
  flush,
  stop,
  onDone,
}: UseSaveShiftOptions): UseSaveShiftReturn {
  const shift = useOpenShift();
  const [problems, setProblems] = useState<StepProblem[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSubmit = async (event?: BaseSyntheticEvent): Promise<void> => {
    event?.preventDefault();
    // A second click while the first save is in flight must not double-post.
    if (useCashierShiftStore.getState().saving) return;
    flush();
    setSaveError(null);

    const store = useCashierShiftStore.getState();
    const result = checkShift(
      store.drafts,
      shift === null || shift.id === null ? '' : String(shift.id),
    );
    setProblems(result.ok ? [] : result.problems);
    // Each step shows what is wrong in it once it is opened.
    store.setShowErrors(!result.ok);
    if (!result.ok) return;

    if (shift === null) {
      setSaveError(
        'Shift data is missing. Please start a shift and complete all steps.',
      );
      return;
    }

    const { creditTotals, fuel, dailySummary, cashClose } = result;
    store.setCreditTotals(creditTotals);
    store.setFuel(fuel);
    store.setDailySummary(dailySummary);
    store.setCashClose(cashClose);

    store.setSaving(true);
    try {
      await finishShift(
        shift,
        buildWrites(
          buildSubmission(
            { shiftClientId: shift.clientId, userId: shift.userId },
            { creditTotals, fuel, dailySummary, cashClose },
          ),
        ),
      );
    } catch (error) {
      store.setSaving(false);
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Saving the shift failed. Please try again.',
      );
      return;
    }
    // Saved and closed: clear the entered data so the next shift starts empty.
    stop();
    store.resetShift();
    onDone();
  };

  return { handleSubmit, problems, saveError };
}
