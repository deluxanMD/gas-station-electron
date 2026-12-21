import type {
  LottoInputRow,
  LottoReconciliationData,
  LottoReportsData,
  ScratchTicketsData,
} from '@/features/daily-shift/manager-shift/types';
import { LOTTO_INPUT_ROWS } from '@/features/daily-shift/manager-shift/manager-shift-step-four/constants';
import { calculateColumn } from '@/features/daily-shift/manager-shift/manager-shift-step-four/calculate';
import {
  isValidAmount,
  isValidSignedAmount,
  parseAmountToCents,
  parseSignedAmountToCents,
} from '@/lib/money';
import type {
  LottoReconciliationFigures,
  LottoReconciliationValues,
} from './types';

function toCents(value: string): number {
  const trimmed = value.trim();
  return isValidAmount(trimmed) ? parseAmountToCents(trimmed) : 0;
}

function toSignedCents(value: string): number {
  const trimmed = value.trim();
  return isValidSignedAmount(trimmed) ? parseSignedAmountToCents(trimmed) : 0;
}

function netInputs(
  lottoReports: LottoReportsData | null,
): Record<LottoInputRow, number> {
  const dayEnd = lottoReports?.columns.dayEnd;
  const previousDay = lottoReports?.previousDay;
  return Object.fromEntries(
    LOTTO_INPUT_ROWS.map((key) => [
      key,
      (dayEnd?.[key] ?? 0) - (previousDay?.[key] ?? 0),
    ]),
  ) as Record<LottoInputRow, number>;
}

// Derived from the scratch tickets and lotto reports plus the manager's entries. Works on unchecked text (an entry that
// is not an amount counts as 0), so the figures show while typing and before the final check.
export function calculateFigures(
  scratchTickets: ScratchTicketsData | null,
  lottoReports: LottoReportsData | null,
  values: Pick<
    LottoReconciliationValues,
    'bullock' | 'bullPayouts' | 'bullLottoWinner' | 'cashNet'
  >,
): LottoReconciliationFigures {
  // The lotto reports' net figures: the day-end slip less the previous day's.
  // A missing report counts as 0 throughout.
  const net = calculateColumn(netInputs(lottoReports));

  // Sold at the terminals: instant tickets plus on-line, sports and gift card sales.
  const instant = scratchTickets?.totalAmountCents ?? 0;
  const online =
    net.netOnline +
    net.sportsProline +
    net.sportsPools -
    net.sportsVoids +
    net.giftSales -
    net.giftVoids;
  const total = instant + online;
  const lottoNet = toCents(values.bullock) - total;

  // Payouts OLG reports, less what the store paid out per its own records.
  const olgPayout =
    net.onlineCashRedem +
    net.sportsCashRedem +
    net.instantCashRedem +
    net.giftCashOut +
    net.netPromotion +
    net.totalFreeTickets;
  const redemNet =
    olgPayout - toCents(values.bullPayouts) - toCents(values.bullLottoWinner);
  const netTotal = lottoNet + redemNet;

  // Activations OLG reports, against the value activated per the shift sheet.
  const activationsOlg = net.activations;
  const activationsShift =
    scratchTickets?.rows.reduce(
      (sum, row) => sum + row.activationsCount * row.denomination * 100,
      0,
    ) ?? 0;
  const activationsNet = activationsOlg - activationsShift;

  return {
    values: {
      instant,
      online,
      total,
      olgPayout,
      lottoNet,
      redemNet,
      net: netTotal,
      activationsOlg,
      activationsShift,
      bottomNet: netTotal + activationsNet,
    },
    activationsNet,
    summaryTotal: netTotal + activationsNet + toSignedCents(values.cashNet),
  };
}

// The checked entries and the figures worked out from them, as saved.
export function buildLottoReconciliation(
  values: LottoReconciliationValues,
  figures: LottoReconciliationFigures,
): LottoReconciliationData {
  return {
    bullockCents: parseAmountToCents(values.bullock),
    bullPayoutsCents: parseAmountToCents(values.bullPayouts),
    bullLottoWinnerCents: parseAmountToCents(values.bullLottoWinner),
    lottoNetCents: figures.values.lottoNet,
    redeemNetCents: figures.values.redemNet,
    activationsNetCents: figures.activationsNet,
    cashNetCents: parseSignedAmountToCents(values.cashNet),
    attribution: values.attribution,
    totalCents: figures.summaryTotal,
  };
}
