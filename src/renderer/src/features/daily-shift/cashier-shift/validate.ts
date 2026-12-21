import { creditTotalsSchema } from './cashier-shift-step-one/schema';
import { EMPTY_CREDIT_TOTALS } from './cashier-shift-step-one/constants';
import { cashCloseSchema } from './cashier-shift-step-four/schema';
import { EMPTY_CASH_CLOSE } from './cashier-shift-step-four/constants';
import { EMPTY_FUEL, FUEL_GRADES } from './cashier-shift-step-two/constants';
import { fuelSchema } from './cashier-shift-step-two/schema';
import { EMPTY_DAILY_SUMMARY } from './cashier-shift-step-three/constants';
import { createDailySummarySchema } from './cashier-shift-step-three/schema';
import {
  formatCentsAsAmount,
  isValidAmount,
  parseAmountToCents,
  parseSignedAmountToCents,
} from '@/lib/money';
import type {
  CashCloseData,
  CreditTotalsCents,
  DailySummaryData,
  FuelData,
  StepDrafts,
} from './types';

export type StepId = 'credit-totals' | 'daily-summary' | 'cash-close' | 'fuel';

export const STEP_TITLES: Record<StepId, string> = {
  'credit-totals': 'Credit Totals',
  'daily-summary': 'Daily Summary Report',
  'cash-close': 'Payouts and Cash on Hand',
  fuel: 'Fuel',
};

export interface StepProblem {
  id: StepId;
  title: string;
  // Set when the step's own fields are fine but the figures do not agree.
  message?: string;
}

export type ShiftCheck =
  | {
      ok: true;
      creditTotals: CreditTotalsCents;
      fuel: FuelData;
      dailySummary: DailySummaryData;
      cashClose: CashCloseData;
    }
  // Every step that needs fixing, in step order.
  | { ok: false; problems: StepProblem[] };

function toCents(value: string): number {
  const trimmed = value.trim();
  return isValidAmount(trimmed) ? parseAmountToCents(trimmed) : 0;
}

const problem = (id: StepId, message?: string): StepProblem => ({
  id,
  title: STEP_TITLES[id],
  ...(message ? { message } : {}),
});

/**
 * The checks the steps skip while the cashier moves through them, made once on all the forms together when the shift
 * is saved and closed. Gives the figures in cents, or every step that needs fixing. A step never opened counts as empty.
 */
export function checkShift(
  drafts: StepDrafts,
  defaultShiftNumber: string,
): ShiftCheck {
  const c = creditTotalsSchema.safeParse(
    drafts.creditTotals ?? EMPTY_CREDIT_TOTALS,
  );
  const d = createDailySummarySchema(defaultShiftNumber).safeParse(
    drafts.dailySummary ?? {
      ...EMPTY_DAILY_SUMMARY,
      shiftNumber: defaultShiftNumber,
    },
  );
  const p = cashCloseSchema.safeParse(drafts.cashClose ?? EMPTY_CASH_CLOSE);
  const f = fuelSchema.safeParse(drafts.fuel ?? EMPTY_FUEL);

  if (!c.success || !d.success || !p.success || !f.success) {
    return {
      ok: false,
      problems: [
        ...(c.success ? [] : [problem('credit-totals')]),
        ...(d.success ? [] : [problem('daily-summary')]),
        ...(p.success ? [] : [problem('cash-close')]),
        ...(f.success ? [] : [problem('fuel')]),
      ],
    };
  }

  const creditTotals: CreditTotalsCents = {
    creditTerminalCents: parseAmountToCents(c.data.creditTerminal),
    creditHostCents: parseAmountToCents(c.data.creditHost),
    debitTerminalCents: parseAmountToCents(c.data.debitTerminal),
    fleetCents: parseAmountToCents(c.data.fleet),
    svRedemptionCents: parseAmountToCents(c.data.svRedemption),
  };
  const fuel: FuelData = {
    grades: f.data.grades.map((grade, index) => ({
      grade: FUEL_GRADES[index],
      volumeCentiLitres: parseAmountToCents(grade.volume),
      totalCents: parseAmountToCents(grade.total),
    })),
    totalVolumeCentiLitres: parseAmountToCents(f.data.totalVolume),
    totalSalesCents: parseAmountToCents(f.data.totalSales),
  };
  const shiftNumber = Number(d.data.shiftNumber);
  const dailySummary: DailySummaryData = {
    dayEndDate: d.data.dayEndDate,
    dayEndTime: d.data.dayEndTime,
    shiftNumber,
    shiftChangeReason:
      String(shiftNumber) === defaultShiftNumber
        ? ''
        : d.data.shiftChangeReason,
    fuelSalesCents: parseAmountToCents(d.data.fuelSales),
    itemSalesCents: parseAmountToCents(d.data.itemSales),
    gstCents: parseAmountToCents(d.data.gst),
    hstCents: parseAmountToCents(d.data.hst),
    pennyRoundingCents: parseSignedAmountToCents(d.data.pennyRounding),
    totalSalesCents: parseAmountToCents(d.data.totalSales),
  };

  const totalPosCents = parseAmountToCents(p.data.totalPos);
  const payouts = p.data.payouts.flatMap((row) =>
    row.type === ''
      ? []
      : [
          {
            description: row.description,
            type: row.type,
            amountCents: toCents(row.amount),
          },
        ],
  );
  const payoutsCents = payouts.reduce(
    (sum, entry) => sum + entry.amountCents,
    0,
  );
  const lottoWinnerCents = parseAmountToCents(p.data.lottoWinner);
  const giftCertificatesCents = parseAmountToCents(p.data.giftCertificates);
  const redemptionsCents = parseAmountToCents(p.data.redemptions);
  const safedropsCents = parseAmountToCents(p.data.safedrops);
  const cashOnHandCents = parseSignedAmountToCents(p.data.cashOnHand);

  // Placeholder formula: the spec leaves "expected amount" to per-site configuration, so cash = sales not paid by
  // card, less cash taken out.
  const expectedCents =
    dailySummary.totalSalesCents -
    totalPosCents -
    payoutsCents -
    lottoWinnerCents -
    giftCertificatesCents -
    redemptionsCents -
    safedropsCents;
  if (cashOnHandCents !== expectedCents) {
    return {
      ok: false,
      problems: [
        problem(
          'cash-close',
          `Cash on Hand does not match the expected ${formatCentsAsAmount(expectedCents)}. Please check the numbers again.`,
        ),
      ],
    };
  }

  return {
    ok: true,
    creditTotals,
    fuel,
    dailySummary,
    cashClose: {
      totalPosCents,
      // Card sales differ from the Credit Totals of step 1; a Manager must be alerted.
      posMismatch:
        totalPosCents !== creditTotals.creditHostCents ||
        totalPosCents !== creditTotals.creditTerminalCents,
      payouts,
      lottoWinnerCents,
      giftCertificatesCents,
      redemptionsCents,
      safedropsCents,
      cashOnHandCents,
    },
  };
}
