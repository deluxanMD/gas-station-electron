import type {
  LottoFullDay,
  LottoInputRow,
  LottoPreviousDay,
  LottoReportsData,
} from '@/features/daily-shift/manager-shift/types';
import { isValidAmount, parseAmountToCents } from '@/lib/money';
import { LOTTO_INPUT_ROWS, MAX_FULL_DAYS } from './constants';
import type {
  LottoCalculated,
  LottoCalculation,
  LottoReportsValues,
} from './types';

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

function inputsFrom(
  cents: (key: LottoInputRow) => number,
): Record<LottoInputRow, number> {
  return Object.fromEntries(
    LOTTO_INPUT_ROWS.map((key) => [key, cents(key)]),
  ) as Record<LottoInputRow, number>;
}

export const ZERO_INPUTS = inputsFrom(() => 0);

// What there is before any report has been saved.
export const NO_LAST_REPORT: LottoPreviousDay = {
  amounts: ZERO_INPUTS,
  reportDate: null,
  reportTime: null,
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole calendar days, counted in UTC so a daylight-saving change cannot skew them.
function dayNumber(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / DAY_MS;
}

function midnightsBetween(
  previous: LottoPreviousDay | null,
  dayEndAt: string,
): number {
  return previous?.reportDate && dayEndAt
    ? dayNumber(dayEndAt.slice(0, 10)) - dayNumber(previous.reportDate)
    : 0;
}

// Why the period from the last report to this day end is impossible, or null.
export function periodProblem(
  previous: LottoPreviousDay | null,
  dayEndAt: string,
): string | null {
  if (!previous?.reportDate || !dayEndAt) return null;
  const last = `${previous.reportDate}T${previous.reportTime ?? '00:00'}`;
  if (dayEndAt <= last) {
    return `The Last OLG Report Date & Time must be after the previous report (${last.replace('T', ' ')}).`;
  }
  const tooLong = midnightsBetween(previous, dayEndAt) > MAX_FULL_DAYS;
  return tooLong
    ? `The Last OLG Report Date & Time is more than ${MAX_FULL_DAYS} days after the previous report. Check the date.`
    : null;
}

// One date for each midnight between the last report and this day end: the day that ended there.
export function fullDayDates(
  previous: LottoPreviousDay | null,
  dayEndAt: string,
): string[] {
  const count = midnightsBetween(previous, dayEndAt);
  if (!previous?.reportDate || !(count > 0) || count > MAX_FULL_DAYS) return [];
  const first = dayNumber(previous.reportDate);
  return Array.from({ length: count }, (_, i) =>
    new Date((first + i) * DAY_MS).toISOString().slice(0, 10),
  );
}

export function pruneDays(
  values: LottoReportsValues,
  dates: readonly string[],
): LottoReportsValues {
  return {
    ...values,
    rows: Object.fromEntries(
      Object.entries(values.rows).map(([key, row]) => [
        key,
        {
          ...row,
          days: Object.fromEntries(
            dates.map((date) => [date, row.days[date] ?? '']),
          ),
        },
      ]),
    ) as LottoReportsValues['rows'],
  };
}

// The sales since the last report: each full day, plus today's slip, less what that report had already counted.
export function netInputs(
  dayEnd: Record<LottoInputRow, number>,
  fullDays: readonly LottoFullDay[],
  previous: Record<LottoInputRow, number>,
): Record<LottoInputRow, number> {
  return inputsFrom((key) =>
    fullDays.reduce(
      (sum, day) => sum + day.amounts[key],
      dayEnd[key] - previous[key],
    ),
  );
}

function typedAmounts(
  rows: LottoReportsValues['rows'],
  dates: readonly string[],
): { dayEnd: Record<LottoInputRow, number>; fullDays: LottoFullDay[] } {
  return {
    dayEnd: inputsFrom((key) => toCents(rows[key].dayEnd)),
    fullDays: dates.map((date) => ({
      date,
      amounts: inputsFrom((key) => toCents(rows[key].days[date] ?? '')),
    })),
  };
}

export function calculateReports(
  values: LottoReportsValues,
  previous: LottoPreviousDay | null,
): LottoCalculation {
  const dates = fullDayDates(previous, values.dayEndAt);
  const { dayEnd, fullDays } = typedAmounts(values.rows, dates);
  const previousAmounts = previous?.amounts ?? ZERO_INPUTS;
  return {
    dates,
    days: Object.fromEntries(
      fullDays.map(({ date, amounts }) => [date, calculateColumn(amounts)]),
    ),
    previousDay: calculateColumn(previousAmounts),
    dayEnd: calculateColumn(dayEnd),
    net: calculateColumn(netInputs(dayEnd, fullDays, previousAmounts)),
  };
}

// What the typed slips add up to, on unchecked text (a cell that is not an amount counts as 0).
export function buildLottoReports(
  values: LottoReportsValues,
  previous: LottoPreviousDay,
): LottoReportsData {
  const dates = fullDayDates(previous, values.dayEndAt);
  const { dayEnd, fullDays } = typedAmounts(values.rows, dates);
  const net = calculateColumn(netInputs(dayEnd, fullDays, previous.amounts));
  const [dayEndDate = '', dayEndTime = ''] = values.dayEndAt.split('T');
  return {
    dayEndDate,
    dayEndTime,
    dayEnd,
    fullDays,
    previousDay: previous,
    netTerminalCents: net.netTerminal,
    netOnlineCents: net.netOnline,
    cashRedemCents:
      net.onlineCashRedem + net.sportsCashRedem + net.instantCashRedem,
    activationsCents: net.activations,
  };
}
