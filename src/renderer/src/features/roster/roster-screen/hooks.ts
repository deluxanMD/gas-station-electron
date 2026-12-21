import { useEffect, useState } from 'react';
import { localDateString } from '@/lib/date';
import {
  assignTillSlot,
  fetchAssignments,
  fetchCashiers,
} from '@/features/roster/api';
import type { RosterState, UseRoster } from './types';

const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

export function useRoster(): UseRoster {
  const [date, setDate] = useState(() => localDateString(new Date()));
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<RosterState>({ status: 'loading' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCashiers(), fetchAssignments(date)])
      .then(([cashiers, assignments]) => {
        if (cancelled) return;
        setLoaded({ status: 'ready', date, cashiers, assignments });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoaded({
          status: 'error',
          message: messageOf(error, 'Unable to load the roster.'),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [date, attempt]);

  // Another day's list must not be shown, or changed, while the chosen day is still loading.
  const state: RosterState =
    loaded.status === 'ready' && loaded.date !== date
      ? { status: 'loading' }
      : loaded;

  const assign = async (
    slotNumber: number,
    tillNumber: number,
    userId: number | null,
  ): Promise<void> => {
    if (state.status !== 'ready' || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await assignTillSlot({ date, slotNumber, tillNumber, userId });
      const cashier = state.cashiers.find((c) => c.id === userId);
      const others = state.assignments.filter(
        (a) => !(a.slotNumber === slotNumber && a.tillNumber === tillNumber),
      );
      setLoaded({
        ...state,
        assignments: cashier
          ? [
              ...others,
              {
                businessDate: date,
                slotNumber,
                tillNumber,
                userId: cashier.id,
                userName: cashier.userName,
              },
            ]
          : others,
      });
    } catch (error) {
      setSaveError(messageOf(error, 'Unable to save the roster.'));
    } finally {
      setSaving(false);
    }
  };

  return {
    date,
    setDate,
    state,
    assign: (slotNumber, tillNumber, userId) =>
      void assign(slotNumber, tillNumber, userId),
    saving,
    saveError,
    retry: () => {
      setLoaded({ status: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}
