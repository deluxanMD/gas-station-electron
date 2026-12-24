import { vi } from 'vitest';
import {
  CONSOLIDATED,
  TODAY_SHIFTS,
} from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/test-utils';

export interface ManagerShiftApiStub {
  // GET /scratch-tickets/latest; a null report means none saved yet.
  scratchLatest?: Response;
  // GET /lotto-reports/latest; a null slip means none saved yet.
  lottoLatest?: Response;
  // GET /fuel-variance, the dip variance report's figures.
  fuelVariance?: Response;
}

// Answers what the manager flow calls: today's shifts, their values and approvals (step 1), the scratch
// ticket and lotto report endpoints they read the previous figures from; saving goes to the device, so anything else fails the test.
export function stubManagerShiftApi({
  scratchLatest = Response.json({ data: null }),
  lottoLatest = Response.json({ data: null }),
  fuelVariance = Response.json({ data: [] }),
}: ManagerShiftApiStub = {}): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn((url: string) => {
    if (url.endsWith('/scratch-tickets/latest')) {
      return Promise.resolve(scratchLatest.clone());
    }
    if (url.endsWith('/lotto-reports/latest')) {
      return Promise.resolve(lottoLatest.clone());
    }
    if (url.includes('/fuel-variance')) {
      return Promise.resolve(fuelVariance.clone());
    }
    if (url.endsWith('/shifts/consolidated')) {
      return Promise.resolve(Response.json({ data: CONSOLIDATED }));
    }
    if (url.endsWith('/tills')) {
      return Promise.resolve(Response.json({ data: [{ tillNumber: 1 }] }));
    }
    if (url.includes('/shift-approvals')) {
      return Promise.resolve(Response.json({ data: [] }));
    }
    return /\/shifts\?role=CASHIER$/.test(url)
      ? Promise.resolve(Response.json({ data: TODAY_SHIFTS }))
      : Promise.reject(new Error(`Unexpected request: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
