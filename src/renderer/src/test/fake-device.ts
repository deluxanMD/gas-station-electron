import { vi } from 'vitest';
import type {
  DeviceKind,
  FinishShiftInput,
  LocalShift,
  SaveDayInput,
  ShiftTill,
  ShiftWriteInput,
} from '@/lib/ipc';

// A shift as the device would report it, closed by the time it is returned from finish.
const shift = (clientId: string): LocalShift => ({
  clientId,
  id: null,
  userId: 4,
  startTime: '2026-11-09T14:00:00.000Z',
  endTime: '2026-11-09T22:00:00.000Z',
  tillNumber: 1,
  slotNumber: 1,
  businessDate: '2026-11-09',
});

// Stops listening; the fake never sends anything to listen to.
const noop = (): void => undefined;

export interface FakeDevice {
  // Every shift that was finished on the device, in order.
  finished: FinishShiftInput[];
  // Every day's records saved on the device (the roles without a shift), in order.
  savedDays: SaveDayInput[];
  // The record sent under `path` in the last finished shift or saved day.
  body: (path: string) => Record<string, unknown> | undefined;
  // The paths of the last finished shift's or saved day's records.
  paths: () => string[];
  // Makes the next finish or day save fail, as if the device could not store it.
  failNextFinish: (message: string) => void;
  // Makes the next start fail, as if the device could not store it.
  failNextStart: (message: string) => void;
}

/** Stands in for the preload API: the only thing mocked in component tests is the boundary to the main process. */
export function installFakeDevice(
  openShift: LocalShift | null = null,
  till: number | null = 1,
  // Defaults to a till when it has a number, and to not set up when it has none.
  kind: DeviceKind | null = till === null ? null : 'till',
): FakeDevice {
  const finished: FinishShiftInput[] = [];
  const savedDays: SaveDayInput[] = [];
  let lastWrites: ShiftWriteInput[] = [];
  let failure: string | null = null;
  let startFailure: string | null = null;

  window.api = {
    outbox: {
      list: vi.fn(() => Promise.resolve([])),
      retry: vi.fn(() => Promise.resolve(true)),
      exportEntries: vi.fn(() => Promise.resolve({ saved: false })),
      counts: vi.fn(),
      enqueue: vi.fn(),
    },
    sync: {
      getState: vi.fn(),
      syncNow: vi.fn(() => Promise.resolve()),
      onState: vi.fn(() => noop),
    },
    cache: {
      get: vi.fn(() => Promise.resolve(null)),
      put: vi.fn(() => Promise.resolve()),
    },
    device: {
      getKind: vi.fn(() => Promise.resolve(kind)),
      markNotATill: vi.fn(() => Promise.resolve()),
      getId: vi.fn(() =>
        Promise.resolve('3f2b8c1e-6d4a-4b7e-9a10-5c2d8e7f1a90'),
      ),
      getTill: vi.fn(() => Promise.resolve(till)),
      setTill: vi.fn(() => Promise.resolve()),
      getSite: vi.fn(() => Promise.resolve(null)),
      setSite: vi.fn(() => Promise.resolve()),
    },
    credentials: {
      remember: vi.fn(() => Promise.resolve()),
      loginOffline: vi.fn(() => Promise.resolve({ status: 'unavailable' })),
    },
    session: {
      set: vi.fn(() => Promise.resolve()),
      release: vi.fn(() => Promise.resolve()),
      renew: vi.fn(() => Promise.resolve(null)),
    },
    shifts: {
      current: vi.fn(() => Promise.resolve(openShift)),
      start: vi.fn((userId: number, till: ShiftTill) => {
        if (startFailure !== null) {
          const message = startFailure;
          startFailure = null;
          return Promise.reject(new Error(message));
        }
        return Promise.resolve({
          ...shift('11111111-1111-4111-8111-111111111111'),
          userId,
          ...till,
          endTime: null,
        });
      }),
      adopt: vi.fn(),
      today: vi.fn(() => Promise.resolve([])),
      consolidate: vi.fn(() =>
        Promise.resolve({
          creditTotals: {
            creditTerminalCents: 0,
            creditTotalCents: 0,
            debitTerminalCents: 0,
            fleetCents: 0,
            svRedemptionCents: 0,
          },
          dailySummary: {
            fuelSalesCents: 0,
            itemSalesCents: 0,
            gstCents: 0,
            hstCents: 0,
            pennyRoundingCents: 0,
            totalSalesCents: 0,
          },
          payoutsAndCash: {
            totalPosCents: 0,
            totalPayoutsCents: 0,
            lottoWinnerCents: 0,
            giftCertificatesCents: 0,
            redemptionsCents: 0,
            safedropsCents: 0,
            cashOnHandCents: 0,
          },
          fuel: {
            totalSalesCents: 0,
          },
          incompleteClientIds: [],
        }),
      ),
      finish: vi.fn((input: FinishShiftInput) => {
        if (failure !== null) {
          const message = failure;
          failure = null;
          return Promise.reject(new Error(message));
        }
        finished.push(input);
        lastWrites = input.writes;
        return Promise.resolve(shift(input.clientId));
      }),
      saveDay: vi.fn((input: SaveDayInput) => {
        if (failure !== null) {
          const message = failure;
          failure = null;
          return Promise.reject(new Error(message));
        }
        savedDays.push(input);
        lastWrites = input.writes;
        return Promise.resolve();
      }),
    },
  } as unknown as Window['api'];

  return {
    finished,
    savedDays,
    body: (path) => lastWrites.find((w) => w.path === path)?.payload,
    paths: () => lastWrites.map((w) => w.path),
    failNextFinish: (message) => {
      failure = message;
    },
    failNextStart: (message) => {
      startFailure = message;
    },
  };
}

export function uninstallFakeDevice(): void {
  // @ts-expect-error the preload API is absent outside the desktop app
  delete window.api;
}
