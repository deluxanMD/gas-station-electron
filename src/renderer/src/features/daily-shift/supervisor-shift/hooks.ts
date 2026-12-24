import { useState } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { saveDayRecords } from '@/features/shift/local';
import { localDateString } from '@/lib/date';
import { useSupervisorShiftStore } from './supervisor-shift-store';
import { buildSupervisorWrites } from './api';
import { checkSupervisorDay } from './validate';
import type {
  SupervisorStepProblem,
  UseFinishSupervisorShift,
  UseStepper,
} from './types';

export function useStepper(stepCount: number): UseStepper {
  const [stepIndex, setStepIndex] = useState(0);

  return {
    stepIndex,
    isFirst: stepIndex === 0,
    isLast: stepIndex === stepCount - 1,
    next: () => setStepIndex((i) => Math.min(i + 1, stepCount - 1)),
    back: () => setStepIndex((i) => Math.max(i - 1, 0)),
    goTo: (index) => setStepIndex(Math.min(Math.max(index, 0), stepCount - 1)),
  };
}

// The last step: saves what the steps collected, under today's business date, on this device; the sync engine sends it
// to the server when it can be reached. The supervisor has no shift to open or close.
export function useFinishSupervisorShift(
  onExit: () => void,
): UseFinishSupervisorShift {
  const dbUserId = useAuthStore((s) => s.dbUserId);
  const [closing, setClosing] = useState(false);
  const [problems, setProblems] = useState<SupervisorStepProblem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const finish = async (): Promise<void> => {
    if (closing) return;
    if (dbUserId === null) {
      setError('You are signed out. Sign in again to save.');
      return;
    }
    const store = useSupervisorShiftStore.getState();
    // Nothing was checked while moving through the steps: everything is checked together here.
    const result = checkSupervisorDay(store.drafts);
    setProblems(result.ok ? [] : result.problems);
    // Each step shows what is wrong in it once it is opened.
    store.setShowErrors(!result.ok);
    if (!result.ok) return;
    const { fuelDelivery, fuelDips } = result;
    store.setFuelDelivery(fuelDelivery);
    store.setFuelDips(fuelDips);
    setClosing(true);
    setError(null);
    try {
      await saveDayRecords(
        dbUserId,
        buildSupervisorWrites(
          { businessDate: localDateString(new Date()), userId: dbUserId },
          { fuelDelivery, fuelDips },
          store.reviewedShifts.map((shift) => shift.shiftId),
        ),
      );
    } catch (error_) {
      setError(
        error_ instanceof Error ? error_.message : 'Unable to save the day.',
      );
      setClosing(false);
      return;
    }
    onExit();
  };

  return { finish: () => void finish(), closing, problems, error };
}
