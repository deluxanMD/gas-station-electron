import { useState } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { buildShiftApprovalWrite } from '@/features/shift/api';
import { saveDayRecords } from '@/features/shift/local';
import { localDateString } from '@/lib/date';
import type { UseFinishShift } from '@/features/shift/types';
import { buildLottoReconciliationRequest } from './manager-shift-step-five/api';
import { buildLottoReportRequest } from './manager-shift-step-four/api';
import { buildScratchTicketsRequest } from './manager-shift-step-three/api';
import { useManagerShiftStore } from './manager-shift-store';
import { checkManagerDay } from './validate';
import type { ManagerStepProblem, UseStepper } from './types';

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

// Saves the three reports under today's business date on this device; the sync engine sends them when the server can
// be reached. The manager has no shift to open or close.
export function useFinishManagerShift(
  onExit: () => void,
): UseFinishShift & { problems: ManagerStepProblem[] } {
  const dbUserId = useAuthStore((s) => s.dbUserId);
  const [closing, setClosing] = useState(false);
  const [problems, setProblems] = useState<ManagerStepProblem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const finish = async (): Promise<void> => {
    if (closing) return;
    if (dbUserId === null) {
      setError('You are signed out. Sign in again to save.');
      return;
    }
    const store = useManagerShiftStore.getState();
    // Nothing was checked while moving through the steps: everything is checked together here.
    const result = checkManagerDay(store.drafts, store.lottoPreviousDay);
    setProblems(result.ok ? [] : result.problems);
    // Each step shows what is wrong in it once it is opened.
    store.setShowErrors(!result.ok);
    if (!result.ok) return;
    const { scratchTickets, lottoReports, lottoReconciliation } = result;
    const { reviewedShifts } = store;
    store.setScratchTickets(scratchTickets);
    store.setLottoReports(lottoReports);
    store.setLottoReconciliation(lottoReconciliation);
    setClosing(true);
    setError(null);
    const businessDate = localDateString(new Date());
    const ids = { businessDate, userId: dbUserId };
    try {
      await saveDayRecords(dbUserId, [
        {
          entity: 'scratch-tickets',
          path: 'scratch-tickets',
          payload: {
            ...buildScratchTicketsRequest(
              dbUserId,
              scratchTickets,
              businessDate,
            ),
          },
        },
        {
          entity: 'lotto-report',
          path: 'lotto-reports',
          payload: { ...buildLottoReportRequest(ids, lottoReports) },
        },
        {
          entity: 'lotto-reconciliation',
          path: 'lotto-reconciliations',
          payload: {
            ...buildLottoReconciliationRequest(ids, lottoReconciliation),
          },
        },
        // The shifts reviewed in step 1 are approved along with the reports.
        ...reviewedShifts.map(({ shiftId }) =>
          buildShiftApprovalWrite(shiftId, dbUserId),
        ),
      ]);
      useManagerShiftStore.getState().reset();
    } catch (error_) {
      setError(
        error_ instanceof Error ? error_.message : 'Unable to post the day.',
      );
      setClosing(false);
      return;
    }
    onExit();
  };

  return { finish: () => void finish(), closing, problems, error };
}
