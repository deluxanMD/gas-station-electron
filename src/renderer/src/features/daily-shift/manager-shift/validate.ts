import {
  buildLottoReports,
  periodProblem,
  fullDayDates,
  pruneDays,
} from './manager-shift-step-four/calculate';
import { EMPTY_LOTTO_REPORTS } from './manager-shift-step-four/constants';
import { lottoReportsSchema } from './manager-shift-step-four/schema';
import { EMPTY_LOTTO_RECONCILIATION } from './manager-shift-step-five/constants';
import {
  buildLottoReconciliation,
  calculateFigures,
} from './manager-shift-step-five/figures';
import { lottoReconciliationSchema } from './manager-shift-step-five/schema';
import { getVisibleScratchDenominations } from './scratch-denominations-store';
import {
  buildScratchTickets,
  zeroHiddenRows,
} from './manager-shift-step-three/calculate';
import { EMPTY_SCRATCH_TICKETS } from './manager-shift-step-three/constants';
import { scratchTicketsSchema } from './manager-shift-step-three/schema';
import type {
  LottoPreviousDay,
  ManagerCheck,
  ManagerDrafts,
  ManagerStepId,
  ManagerStepProblem,
} from './types';

export const MANAGER_STEP_TITLES: Record<ManagerStepId, string> = {
  'instant-scratch-tickets': 'Instant Scratch Tickets',
  'lotto-reports': 'Lotto Reports',
  'lotto-reconciliation': 'Lotto Reconciliation',
};

const problem = (id: ManagerStepId, message?: string): ManagerStepProblem => ({
  id,
  title: MANAGER_STEP_TITLES[id],
  ...(message ? { message } : {}),
});

/**
 * The checks the steps skip while the manager moves through them, made once on all the forms together when the day is
 * posted. Gives the figures as saved, or every step that needs fixing. A step never opened counts as empty.
 */
export function checkManagerDay(
  drafts: ManagerDrafts,
  previousDay: LottoPreviousDay | null,
): ManagerCheck {
  const visibleBills = getVisibleScratchDenominations();
  const scratch = scratchTicketsSchema.safeParse(
    zeroHiddenRows(
      drafts.scratchTickets ?? EMPTY_SCRATCH_TICKETS,
      visibleBills,
    ),
  );
  const lottoDraft = drafts.lottoReports ?? EMPTY_LOTTO_REPORTS;
  // Figures typed for days no longer in the period are not on screen, so they are not checked.
  const lotto = lottoReportsSchema.safeParse(
    pruneDays(lottoDraft, fullDayDates(previousDay, lottoDraft.dayEndAt)),
  );
  const period = periodProblem(previousDay, lottoDraft.dayEndAt);
  const reconciliation = lottoReconciliationSchema.safeParse(
    drafts.lottoReconciliation ?? EMPTY_LOTTO_RECONCILIATION,
  );

  if (
    !scratch.success ||
    !lotto.success ||
    previousDay === null ||
    period !== null ||
    !reconciliation.success
  ) {
    return {
      ok: false,
      problems: [
        ...(scratch.success
          ? []
          : [
              problem(
                'instant-scratch-tickets',
                // The number is not shown on the step, so say what is missing.
                drafts.scratchTickets?.shiftNumber === ''
                  ? 'No shift has a till for this day. Check step 1.'
                  : undefined,
              ),
            ]),
        ...(lotto.success && previousDay !== null && period === null
          ? []
          : [
              problem(
                'lotto-reports',
                previousDay === null
                  ? "The previous day's figures have not loaded. Open Lotto Reports and retry."
                  : (period ?? undefined),
              ),
            ]),
        ...(reconciliation.success ? [] : [problem('lotto-reconciliation')]),
      ],
    };
  }

  const scratchTickets = buildScratchTickets(scratch.data, visibleBills);
  const lottoReports = buildLottoReports(lotto.data, previousDay);
  const figures = calculateFigures(
    scratchTickets,
    lottoReports,
    reconciliation.data,
  );
  return {
    ok: true,
    scratchTickets,
    lottoReports,
    lottoReconciliation: buildLottoReconciliation(reconciliation.data, figures),
  };
}
