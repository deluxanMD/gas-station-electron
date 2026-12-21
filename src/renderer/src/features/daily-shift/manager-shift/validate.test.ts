import { describe, expect, it } from 'vitest';
import { EMPTY_LOTTO_REPORTS } from './manager-shift-step-four/constants';
import { ZERO_INPUTS } from './manager-shift-step-four/calculate';
import { EMPTY_LOTTO_RECONCILIATION } from './manager-shift-step-five/constants';
import { SCRATCH_DENOMINATIONS } from './manager-shift-step-three/constants';
import { checkManagerDay } from './validate';
import type { ManagerDrafts } from './types';

const FILLED: ManagerDrafts = {
  scratchTickets: {
    shiftNumber: '1',
    rows: SCRATCH_DENOMINATIONS.map(() => ({
      open: '10',
      close: '4',
      activations: '0',
    })),
  },
  lottoReports: EMPTY_LOTTO_REPORTS,
  lottoReconciliation: {
    ...EMPTY_LOTTO_RECONCILIATION,
    bullock: '0',
    bullPayouts: '0',
    bullLottoWinner: '0',
  },
};

describe('checkManagerDay', () => {
  it('lists every step that needs fixing, in step order, for steps never opened', () => {
    const result = checkManagerDay(
      { scratchTickets: null, lottoReports: null, lottoReconciliation: null },
      ZERO_INPUTS,
    );
    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.problems.map((p) => p.id)).toEqual([
      'instant-scratch-tickets',
      'lotto-reconciliation',
    ]);
  });

  it('flags the lotto reports when the previous day figures never loaded', () => {
    const result = checkManagerDay(FILLED, null);
    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.problems).toMatchObject([
      { id: 'lotto-reports', message: expect.stringMatching(/not loaded/) },
    ]);
  });

  it('turns the typed text into the figures saved once everything is right', () => {
    const result = checkManagerDay(FILLED, ZERO_INPUTS);
    // 6 sold of each denomination: 6 x (1+2+3+4+5+10+20+25+30+50+100) dollars.
    const cents =
      SCRATCH_DENOMINATIONS.reduce((sum, d) => sum + d, 0) * 6 * 100;
    expect(result).toMatchObject({
      ok: true,
      scratchTickets: { totalAmountCents: cents },
      // Lotto Net is Bullock (0) less the total sold.
      lottoReconciliation: { lottoNetCents: -cents },
    });
  });
});
