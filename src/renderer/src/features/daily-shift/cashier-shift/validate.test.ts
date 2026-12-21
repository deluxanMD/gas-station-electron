import { describe, expect, it } from 'vitest';
import { FUEL_GRADES } from './cashier-shift-step-two/constants';
import { checkShift } from './validate';
import type { StepDrafts } from './types';

const CREDIT = {
  creditTerminal: '10',
  creditHost: '10',
  debitTerminal: '0',
  fleet: '0',
  svRedemption: '0',
};
const FUEL = {
  grades: FUEL_GRADES.map(() => ({ volume: '100', total: '150.25' })),
  totalVolume: '500',
  totalSales: '751.25',
};
const SUMMARY = {
  dayEndDate: '2026-11-09',
  dayEndTime: '23:30',
  shiftNumber: '7',
  shiftChangeReason: '',
  fuelSales: '60',
  itemSales: '30',
  gst: '10',
  hst: '0',
  pennyRounding: '0',
  totalSales: '100',
};
const blankRow = { description: '', type: '' as const, amount: '' };
// Sales 100.00 less POS 10.00, a 7.25 vendor payout, lotto winner 5.00 and safedrops 20.00 leaves 57.75.
const CASH = {
  totalPos: '10',
  payouts: [
    { description: 'Bread', type: 'vendor' as const, amount: '7.25' },
    blankRow,
    blankRow,
    blankRow,
    blankRow,
  ],
  lottoWinner: '5',
  giftCertificates: '0',
  redemptions: '0',
  safedrops: '20',
  cashOnHand: '57.75',
};
const FILLED: StepDrafts = {
  creditTotals: CREDIT,
  fuel: FUEL,
  dailySummary: SUMMARY,
  cashClose: CASH,
};

const ids = (drafts: StepDrafts): string[] => {
  const result = checkShift(drafts, '7');
  return result.ok ? [] : result.problems.map((p) => p.id);
};

describe('checkShift', () => {
  it('gives every step in cents when all are right', () => {
    expect(checkShift(FILLED, '7')).toMatchObject({
      ok: true,
      creditTotals: { creditHostCents: 1000 },
      fuel: { totalVolumeCentiLitres: 50_000, totalSalesCents: 75_125 },
      dailySummary: { shiftNumber: 7, totalSalesCents: 10_000 },
      cashClose: { cashOnHandCents: 5775, posMismatch: false },
    });
  });

  it('lists every step when nothing was ever opened', () => {
    expect(
      ids({
        creditTotals: null,
        fuel: null,
        dailySummary: null,
        cashClose: null,
      }),
    ).toEqual(['credit-totals', 'daily-summary', 'cash-close', 'fuel']);
  });

  it('reports every step that needs fixing, not only the first, in step order', () => {
    expect(
      ids({
        ...FILLED,
        creditTotals: { ...CREDIT, fleet: '' },
        fuel: { ...FUEL, totalVolume: '499.99' },
      }),
    ).toEqual(['credit-totals', 'fuel']);
  });

  it('refuses a daily summary whose parts do not add up', () => {
    expect(
      ids({ ...FILLED, dailySummary: { ...SUMMARY, totalSales: '999' } }),
    ).toEqual(['daily-summary']);
  });

  it('asks for a reason only when the shift number was changed', () => {
    const changed = { ...SUMMARY, shiftNumber: '8' };
    expect(ids({ ...FILLED, dailySummary: changed })).toEqual([
      'daily-summary',
    ]);
    expect(
      ids({
        ...FILLED,
        dailySummary: { ...changed, shiftChangeReason: 'Missed shift' },
      }),
    ).toEqual([]);
  });

  it('accepts a negative Cash on Hand that is the expected amount', () => {
    const result = checkShift(
      {
        ...FILLED,
        cashClose: { ...CASH, lottoWinner: '100', cashOnHand: '-37.25' },
      },
      '7',
    );
    expect(result).toMatchObject({
      ok: true,
      cashClose: { cashOnHandCents: -3725 },
    });
  });

  it('says what Cash on Hand should be when it is not the expected amount', () => {
    const result = checkShift(
      { ...FILLED, cashClose: { ...CASH, cashOnHand: '1' } },
      '7',
    );
    expect(result).toMatchObject({
      ok: false,
      problems: [
        {
          id: 'cash-close',
          message: expect.stringContaining('expected 57.75'),
        },
      ],
    });
  });

  it('flags a Total POS that differs from the credit totals', () => {
    const result = checkShift(
      {
        ...FILLED,
        cashClose: { ...CASH, totalPos: '12', cashOnHand: '55.75' },
      },
      '7',
    );
    expect(result).toMatchObject({
      ok: true,
      cashClose: { posMismatch: true },
    });
  });
});
