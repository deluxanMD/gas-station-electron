import { useState } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { saveDayRecords } from '@/features/shift/local';
import { localDateString } from '@/lib/date';
import { useSupervisorShiftStore } from './supervisor-shift-store';
import { buildSupervisorWrites } from './api';
import type { UseFinishSupervisorShift, UseStepper } from './types';

export function useStepper(stepCount: number): UseStepper {
  const [stepIndex, setStepIndex] = useState(0);

  return {
    stepIndex,
    isFirst: stepIndex === 0,
    isLast: stepIndex === stepCount - 1,
    next: () => setStepIndex((i) => Math.min(i + 1, stepCount - 1)),
    back: () => setStepIndex((i) => Math.max(i - 1, 0)),
  };
}

// The last step: saves what the steps collected, under today's business date, on this device; the sync engine sends it
// to the server when it can be reached. The supervisor has no shift to open or close.
export function useFinishSupervisorShift(
  onExit: () => void,
): UseFinishSupervisorShift {
  const dbUserId = useAuthStore((s) => s.dbUserId);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = async (): Promise<void> => {
    if (closing) return;
    if (dbUserId === null) {
      setError('You are signed out. Sign in again to save.');
      return;
    }
    const { fuelDelivery, fuelDips, selectedSlot } =
      useSupervisorShiftStore.getState();
    if (!fuelDips) {
      setError('Enter the fuel dips before finishing.');
      return;
    }
    setClosing(true);
    setError(null);
    try {
      await saveDayRecords(
        dbUserId,
        buildSupervisorWrites(
          { businessDate: localDateString(new Date()), userId: dbUserId },
          { fuelDelivery, fuelDips },
          selectedSlot,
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

  return { finish: () => void finish(), closing, error };
}
