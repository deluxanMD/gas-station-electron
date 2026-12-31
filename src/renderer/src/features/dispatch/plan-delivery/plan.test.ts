import { describe, expect, it } from 'vitest';
import { EquipmentType, FuelProduct } from '@/features/dispatch/constants';
import type { SiteForecast } from '@/features/dispatch/types';
import {
  buildTripRequest,
  isOutOfRotation,
  roomFor,
  unloadTotals,
} from './plan';
import type { CompartmentDraft, PlanDraft } from './types';

const FORECASTS: SiteForecast[] = [
  {
    siteId: 1,
    siteName: 'Main',
    lastDipAt: null,
    daysToRunout: null,
    dipRequestedAt: null,
    tanks: [
      {
        product: FuelProduct.Regular,
        volumeLitres: 0,
        dipTcVolumeLitres: 0,
        dipUllage90Litres: 10_000,
        availableLitres: 10_000,
        avgDailySalesLitres: null,
        daysToRunout: null,
      },
    ],
  },
];

const fill = (litres: string): CompartmentDraft => ({
  product: FuelProduct.Regular,
  siteId: '1',
  litres,
});

const draft = (...compartments: CompartmentDraft[]): PlanDraft => ({
  plannedDate: '2026-12-24',
  origin: 'Yard',
  truckId: '1',
  trailerId: '2',
  driverId: '3',
  loads: [{ key: 'a', terminal: 'T1', compartments }],
});

const empty: CompartmentDraft = { product: '', siteId: '', litres: '' };
const build = (plan: PlanDraft): ReturnType<typeof buildTripRequest> =>
  buildTripRequest(plan, [8000, 8000], FORECASTS);

describe('buildTripRequest', () => {
  it('sends the filled compartments with their numbers', () => {
    expect(build(draft(empty, fill('5000')))).toMatchObject({
      request: {
        loads: [
          {
            compartments: [{ compartmentNumber: 2, litres: 5000, siteId: 1 }],
          },
        ],
      },
    });
  });

  it('refuses more than a compartment holds', () => {
    expect(build(draft(fill('9000')))).toMatchObject({
      error: expect.stringContaining('holds 8000'),
    });
  });

  it('refuses compartments that together exceed the site ullage', () => {
    expect(build(draft(fill('6000'), fill('6000')))).toMatchObject({
      error: expect.stringContaining('ullage'),
    });
  });

  it('refuses a half filled compartment and an empty load', () => {
    expect(build(draft({ ...empty, litres: '5' }))).toHaveProperty('error');
    expect(build(draft(empty))).toHaveProperty('error');
  });
});

describe('roomFor', () => {
  it('takes off what other compartments already send there', () => {
    const plan = draft(fill('4000'), fill(''));
    expect(
      roomFor(
        FORECASTS,
        plan.loads,
        1,
        FuelProduct.Regular,
        plan.loads[0].compartments[1],
      ),
    ).toBe(6000);
  });

  it('is unknown for a tank with no dip', () => {
    expect(roomFor(FORECASTS, [], 2, FuelProduct.Regular)).toBeNull();
  });
});

describe('unloadTotals', () => {
  it('adds up what each site receives', () => {
    expect(unloadTotals(draft(fill('10'), fill('5')).loads)).toEqual([
      { siteId: 1, product: FuelProduct.Regular, litres: 15 },
    ]);
  });
});

describe('isOutOfRotation', () => {
  const outage = {
    id: 1,
    equipmentType: EquipmentType.Truck,
    equipmentId: 4,
    fromDate: '2026-12-20',
    toDate: '2026-12-22',
    reason: null,
  };

  it.each([
    ['2026-12-19', false],
    ['2026-12-20', true],
    ['2026-12-22', true],
    ['2026-12-23', false],
  ])('on %s is %s', (date, expected) => {
    expect(isOutOfRotation([outage], EquipmentType.Truck, 4, date)).toBe(
      expected,
    );
  });
});

describe('a plan with no load', () => {
  it('is refused', () => {
    expect(build({ ...draft(), loads: [] })).toEqual({ error: 'Add a load.' });
  });
});
