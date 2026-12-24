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
    assignedTill: 1,
    businessDate: '2026-11-09',
  },
  {
    id: 12,
    clientId: null,
    userId: 4,
    userName: 'cashier2',
    startTime: '2026-11-09T16:00:00.000Z',
    endTime: '2026-11-09T19:00:00.000Z',
    tillNumber: 2,
    slotNumber: 1,
    assignedTill: 2,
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
    if (url.endsWith('/till')) {
      return Promise.resolve(Response.json({ data: {} }));
    }
    if (url.endsWith('/tills')) {
      return Promise.resolve(
        Response.json({
          data: [1, 2, 3, 4].map((tillNumber) => ({ tillNumber })),
        }),
      );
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

// Four submitted shifts, two on each of tills 1 and 2.
export const FOUR_SHIFTS: ShiftWithUser[] = [
  ...TODAY_SHIFTS,
  { ...TODAY_SHIFTS[0], id: 15, endTime: '2026-11-09T20:00:00.000Z' },
  { ...TODAY_SHIFTS[1], id: 16, endTime: '2026-11-09T21:00:00.000Z' },
];

// The first shift of the day is approved.
export const APPROVALS = [
  {
    shiftId: 11,
    approvedBy: 'demo_supervisor',
    approverRole: 'SUPERVISOR',
    approvedAt: '2026-11-09T20:00:00.000Z',
  },
];
