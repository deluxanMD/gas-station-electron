import type {
  LottoColumn,
  LottoInputRow,
  LottoReportsData,
} from '@/features/daily-shift/manager-shift/types';
import { isValidAmount, parseAmountToCents } from '@/lib/money';
import { LOTTO_INPUT_ROWS } from './constants';
import type { LottoCalculated, LottoReportsValues } from './types';

function toCents(value: string): number {
  const trimmed = value.trim();
  return isValidAmount(trimmed) ? parseAmountToCents(trimmed) : 0;
}

// Subtotal formulas are assumptions: the spec only shows the row names.
export function calculateColumn(
  inputs: Record<LottoInputRow, number>,
): LottoCalculated {
  const netOnline = inputs.onlineNetSales - inputs.onlineCashRedem;
  const netSports =
    inputs.sportsProline +
    inputs.sportsPools -
    inputs.sportsVoids -
    inputs.sportsCashRedem;
  const netGiftCard = inputs.giftSales - inputs.giftVoids - inputs.giftCashOut;
  return {
    ...inputs,
    netOnline,
    netSports,
    netGiftCard,
    totalFreeTickets: inputs.freeOnline + inputs.freeInstant,
    netTerminal: netOnline + netSports + netGiftCard - inputs.instantCashRedem,
  };
}

export function columnInputs(
  rows: LottoReportsValues['rows'],
  column: LottoColumn,
): Record<LottoInputRow, number> {
  return Object.fromEntries(
    LOTTO_INPUT_ROWS.map((key) => [key, toCents(rows[key][column])]),
  ) as Record<LottoInputRow, number>;
}

export const ZERO_INPUTS = Object.fromEntries(
  LOTTO_INPUT_ROWS.map((key) => [key, 0]),
) as Record<LottoInputRow, number>;

// The three slips worked out, and the day-end slip net of the previous day's.
export function calculateReports(
  rows: LottoReportsValues['rows'],
  previousAmounts: Record<LottoInputRow, number>,
): {
  calculated: Record<LottoColumn, LottoCalculated>;
  previousDay: LottoCalculated;
  net: LottoCalculated;
} {
  const calculated = {
    yesterday: calculateColumn(columnInputs(rows, 'yesterday')),
    fullDay: calculateColumn(columnInputs(rows, 'fullDay')),
    dayEnd: calculateColumn(columnInputs(rows, 'dayEnd')),
  };
  const previousDay = calculateColumn(previousAmounts);
  // Net = today's day-end slip less the previous day's.
  const net = Object.fromEntries(
    Object.entries(calculated.dayEnd).map(([key, cents]) => [
      key,
      cents - previousDay[key as keyof LottoCalculated],
    ]),
  ) as LottoCalculated;
  return { calculated, previousDay, net };
}

// What the typed slips add up to, on unchecked text (a cell that is not an amount counts as 0).
export function buildLottoReports(
  values: LottoReportsValues,
  previousAmounts: Record<LottoInputRow, number>,
): LottoReportsData {
  const { net } = calculateReports(values.rows, previousAmounts);
  return {
    dates: values.dates,
    reportTimes: values.reportTimes,
    columns: {
      yesterday: columnInputs(values.rows, 'yesterday'),
      fullDay: columnInputs(values.rows, 'fullDay'),
      dayEnd: columnInputs(values.rows, 'dayEnd'),
    },
    previousDay: previousAmounts,
    netTerminalCents: net.netTerminal,
    netOnlineCents: net.netOnline,
    cashRedemCents:
      net.onlineCashRedem + net.sportsCashRedem + net.instantCashRedem,
    activationsCents: net.activations,
  };
}
