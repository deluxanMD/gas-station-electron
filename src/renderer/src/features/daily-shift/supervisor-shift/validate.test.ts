import { describe, expect, it } from 'vitest';
import { checkSupervisorDay } from './validate';
import type { SupervisorDrafts } from './types';

const DIPS = {
  date: '2026-11-09',
  time: '22:15',
  products: [
    { tcVolume: '10000.50', ullage90: '2500' },
    { tcVolume: '1', ullage90: '2' },
    { tcVolume: '3', ullage90: '4' },
  ],
};

describe('checkSupervisorDay', () => {
  it('asks for the dips when the step was never opened, and treats a blank delivery as none', () => {
    const result = checkSupervisorDay({ fuelDelivery: null, fuelDips: null });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems.map((p) => p.id)).toEqual(['fuel-dips']);
    }
  });

  it('flags a delivery whose total is not the sum of the grades', () => {
    const drafts: SupervisorDrafts = {
      fuelDelivery: {
        date: '2026-11-08',
        bolNumber: 'BOL-1',
        reg: '5000',
        prem: '2000.50',
        diesel: '3000',
        total: '10000',
      },
      fuelDips: DIPS,
    };
    const result = checkSupervisorDay(drafts);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems.map((p) => p.id)).toEqual(['fuel-delivery']);
    }
  });

  it('turns the typed text into litres in hundredths once everything is right', () => {
    const result = checkSupervisorDay({ fuelDelivery: null, fuelDips: DIPS });
    expect(result).toMatchObject({
      ok: true,
      fuelDelivery: null,
      fuelDips: {
        date: '2026-11-09',
        products: [
          {
            product: 'REGULAR',
            tcVolumeCentiLitres: 1_000_050,
            ullage90CentiLitres: 250_000,
          },
          { product: 'PREMIUM' },
          { product: 'DIESEL' },
        ],
      },
    });
  });
});
