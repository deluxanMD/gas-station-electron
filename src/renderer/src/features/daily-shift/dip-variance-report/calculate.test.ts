import { describe, expect, it } from 'vitest';
import { calculateDay } from './calculate';
import type { FuelVarianceDay } from './types';

const NONE = { regular: 0, premium: 0, diesel: 0 };

// The first day of the Greenbook sheet.
const PREVIOUS: FuelVarianceDay = {
  businessDate: '2026-11-08',
  dispensed: { reg87: 0, extra89: 0, supr91: 0, plus93: 0, diesel: 0 },
  delivered: NONE,
  missingFuel: [],
  dip: { regular: 73_250, premium: 11_326, diesel: 8993 },
};
const DAY: FuelVarianceDay = {
  businessDate: '2026-11-09',
  dispensed: {
    reg87: 7918.12,
    extra89: 289.26,
    supr91: 516.27,
    plus93: 255.16,
    diesel: 90.64,
  },
  delivered: NONE,
  missingFuel: [],
  dip: { regular: 64_929, premium: 10_618, diesel: 8902 },
};

describe('calculateDay', () => {
  it('draws the 89 and 91 sales from the 87 and 93 tanks, as the sheet does', () => {
    const figures = calculateDay(DAY, PREVIOUS);

    expect(figures['reg-e-87'].theoretical).toBeCloseTo(64_966.95, 2);
    expect(figures['reg-e-87'].variance).toBeCloseTo(-37.95, 2);
    // Variance is measured against what the grade itself sold.
    expect(figures['reg-e-87'].variancePct).toBeCloseTo(-0.48, 2);
    expect(figures['eplus-93'].theoretical).toBeCloseTo(10_630.24, 2);
    expect(figures['eplus-93'].variancePct).toBeCloseTo(-4.8, 1);
    expect(figures.diesel.theoretical).toBeCloseTo(8902.36, 2);
  });

  it('adds the delivery to the tank', () => {
    const figures = calculateDay(
      {
        ...DAY,
        dispensed: { ...DAY.dispensed, extra89: 0, supr91: 0 },
        delivered: { regular: 47_197, premium: 0, diesel: 0 },
      },
      PREVIOUS,
    );

    expect(figures['reg-e-87'].theoretical).toBeCloseTo(
      73_250 + 47_197 - 7918.12,
      2,
    );
  });

  it('shows only what was dispensed for the grades without a tank', () => {
    expect(calculateDay(DAY, PREVIOUS)['extr-e-89']).toEqual({
      opening: null,
      delivery: null,
      dispensed: 289.26,
      theoretical: null,
      actual: null,
      variance: null,
      variancePct: null,
    });
  });

  it('leaves the theoretical dip and variance empty when there is no opening or no dip', () => {
    const noOpening = calculateDay(DAY, undefined)['reg-e-87'];
    expect(noOpening).toMatchObject({
      opening: null,
      theoretical: null,
      variance: null,
      actual: 64_929,
    });

    const noDip = calculateDay({ ...DAY, dip: null }, PREVIOUS)['reg-e-87'];
    expect(noDip.actual).toBeNull();
    expect(noDip.variance).toBeNull();
    expect(noDip.theoretical).not.toBeNull();
  });

  it('counts what the supervisor has typed but not saved yet', () => {
    const figures = calculateDay({ ...DAY, dip: null }, PREVIOUS, {
      delivery: { regular: 1000, premium: 0, diesel: 0 },
      dip: { regular: 65_000, premium: 10_000, diesel: 8900 },
    });

    expect(figures['reg-e-87'].actual).toBe(65_000);
    expect(figures['reg-e-87'].delivery).toBe(1000);
  });
});
