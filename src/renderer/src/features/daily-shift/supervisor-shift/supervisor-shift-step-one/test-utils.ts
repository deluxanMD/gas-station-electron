import { vi } from 'vitest';
import type { ConsolidatedShifts, ShiftWithUser } from '@/features/shift/types';

export const TODAY_SHIFTS: ShiftWithUser[] = [
  {
    id: 11,
    clientId: null,
    userId: 3,
    userName: 'cashier1',
    startTime: '2026-11-09T08:00:00.000Z',
    endTime: '2026-11-09T16:00:00.000Z',
    tillNumber: 1,
    slotNumber: 1,
    businessDate: '2026-11-09',
  },
  {
    id: 12,
    clientId: null,
    userId: 4,
    userName: 'cashier2',
    startTime: '2026-11-09T16:00:00.000Z',
    endTime: null,
    tillNumber: 2,
    slotNumber: 1,
    businessDate: '2026-11-09',
  },
];

export const THREE_TILLS: ShiftWithUser[] = [
  ...TODAY_SHIFTS,
  {
    id: 13,
    clientId: null,
    userId: 5,
    userName: 'cashier3',
    startTime: '2026-11-09T18:00:00.000Z',
    endTime: null,
    tillNumber: 3,
    slotNumber: 1,
    businessDate: '2026-11-09',
  },
];

export const CONSOLIDATED: ConsolidatedShifts = {
  shiftIds: ['11', '12'],
  incompleteShiftIds: [],
  creditTotals: {
    creditTerminalCents: 1000,
    creditTotalCents: 1000,
    debitTerminalCents: 200,
    fleetCents: 0,
    svRedemptionCents: 50,
  },
  dailySummary: {
    fuelSalesCents: 6000,
    itemSalesCents: 3000,
    gstCents: 1000,
    hstCents: 0,
    pennyRoundingCents: -2,
    totalSalesCents: 9998,
  },
  payoutsAndCash: {
    totalPosCents: 1000,
    totalPayoutsCents: 725,
    lottoWinnerCents: 500,
    giftCertificatesCents: 0,
    redemptionsCents: 0,
    safedropsCents: 2000,
    cashOnHandCents: 5773,
  },
  fuel: {
    totalSalesCents: 4500,
  },
};

interface ShiftApiStub {
  shifts?: Response;
  consolidated?: Response;
  approvals?: Response;
  // GET /fuel-variance, the dip variance report's figures.
  fuelVariance?: Response;
}

// Answers the shift list, the approvals, the consolidated call and the dip variance figures; saving goes to the device, so anything else fails the test.
export function stubShiftApi({
  shifts = Response.json({ data: TODAY_SHIFTS }),
  consolidated = Response.json({ data: CONSOLIDATED }),
  approvals = Response.json({ data: [] }),
  fuelVariance = Response.json({ data: [] }),
}: ShiftApiStub = {}): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn((url: string) => {
    if (url.endsWith('/shifts/consolidated')) {
      return Promise.resolve(consolidated.clone());
    }
    if (url.includes('/shift-approvals')) {
      return Promise.resolve(approvals.clone());
    }
    if (url.includes('/fuel-variance')) {
      return Promise.resolve(fuelVariance.clone());
    }
    return /\/shifts\?role=CASHIER$/.test(url)
      ? Promise.resolve(shifts.clone())
      : Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Two shifts of the day: slot 1 with two tills, slot 2 with two more.
export const TWO_SLOTS: ShiftWithUser[] = [
  ...TODAY_SHIFTS,
  {
    id: 15,
    clientId: null,
    userId: 3,
    userName: 'cashier1',
    startTime: '2026-11-09T17:00:00.000Z',
    endTime: null,
    tillNumber: 1,
    slotNumber: 2,
    businessDate: '2026-11-09',
  },
  {
    id: 16,
    clientId: null,
    userId: 4,
    userName: 'cashier2',
    startTime: '2026-11-09T17:00:00.000Z',
    endTime: null,
    tillNumber: 2,
    slotNumber: 2,
    businessDate: '2026-11-09',
  },
];

// Slot 1 of the day is approved.
export const APPROVALS = [
  {
    businessDate: '2026-11-09',
    slotNumber: 1,
    approvedBy: 'demo_supervisor',
    approverRole: 'SUPERVISOR',
    approvedAt: '2026-11-09T20:00:00.000Z',
  },
];
