import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { migrate } from '../db/database';
import { Outbox } from '../outbox/outbox';
import { ShiftMap } from '../sync/shiftMap';
import { LocalShifts } from './localShifts';

const ID_1 = '3f2b8c1e-6d4a-4b7e-9a10-5c2d8e7f1a90';
const ID_2 = '9a1b8c1e-6d4a-4b7e-9a10-5c2d8e7f1a91';

const TILL_1 = { tillNumber: 1, slotNumber: 1 };
const TILL_2 = { tillNumber: 2, slotNumber: 1 };

let db: Database.Database;
let outbox: Outbox;
let shifts: LocalShifts;
let clock: Date;
let ids: string[];

beforeEach(() => {
  db = new Database(':memory:');
  migrate(db);
  clock = new Date('2026-01-01T08:00:00.000Z');
  outbox = new Outbox(db, () => clock);
  ids = [ID_1, ID_2];
  shifts = new LocalShifts(
    db,
    outbox,
    () => clock,
    () => ids.shift() as string,
  );
});

describe('LocalShifts.start', () => {
  it('opens a shift with a device-made id and queues its start', () => {
    const shift = shifts.start(7, TILL_1);

    expect(shift).toEqual({
      clientId: ID_1,
      id: null,
      userId: 7,
      startTime: '2026-01-01T08:00:00.000Z',
      endTime: null,
      tillNumber: 1,
      slotNumber: 1,
      businessDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(outbox.list()).toHaveLength(1);
    expect(outbox.list()[0]).toMatchObject({
      entity: 'shift-start',
      path: 'shifts',
      shiftClientId: ID_1,
      payload: {
        userId: 7,
        clientId: ID_1,
        startTime: '2026-01-01T08:00:00.000Z',
        tillNumber: 1,
        slotNumber: 1,
        businessDate: shift.businessDate,
      },
    });
  });

  it('dates the shift by the device calendar day, not the UTC day', () => {
    clock = new Date(2026, 0, 1, 23, 30);

    expect(shifts.start(7, TILL_1).businessDate).toBe('2026-01-01');
  });

  it('refuses a till that already has a shift for the slot today, even a finished one', () => {
    clock = new Date(2026, 0, 1, 9, 0);
    shifts.start(7, TILL_1);
    shifts.finish({ clientId: ID_1, writes: [] });

    expect(() => shifts.start(8, TILL_1)).toThrow(
      'Till 1 already has a shift for slot 1 today.',
    );
    expect(
      outbox.list().filter((e) => e.entity === 'shift-start'),
    ).toHaveLength(1);
  });

  it('lets the same till be worked in another slot, and another till in the same slot', () => {
    ids.push('7c1b8c1e-6d4a-4b7e-9a10-5c2d8e7f1a92');
    clock = new Date(2026, 0, 1, 9, 0);
    shifts.start(7, TILL_1);
    shifts.finish({ clientId: ID_1, writes: [] });

    expect(shifts.start(8, { tillNumber: 1, slotNumber: 2 }).clientId).toBe(
      ID_2,
    );
    expect(shifts.start(9, TILL_2).tillNumber).toBe(2);
  });

  it('lets a till be worked again the next day', () => {
    clock = new Date(2026, 0, 1, 9, 0);
    shifts.start(7, TILL_1);
    shifts.finish({ clientId: ID_1, writes: [] });
    clock = new Date(2026, 0, 2, 9, 0);

    expect(shifts.start(8, TILL_1).businessDate).toBe('2026-01-02');
  });

  it('returns the shift already open instead of starting a second one', () => {
    shifts.start(7, TILL_1);

    expect(shifts.start(7, TILL_1).clientId).toBe(ID_1);
    expect(outbox.list()).toHaveLength(1);
  });

  it('keeps users apart', () => {
    shifts.start(7, TILL_1);

    expect(shifts.start(8, TILL_2).clientId).toBe(ID_2);
    expect(shifts.current(7)?.clientId).toBe(ID_1);
  });

  it('reports the server id once the start was confirmed', () => {
    shifts.start(7, TILL_1);
    new ShiftMap(db).set(ID_1, 42);

    expect(shifts.current(7)?.id).toBe(42);
  });
});

describe('LocalShifts.finish', () => {
  const writes = [
    {
      entity: 'payouts',
      path: 'payouts',
      payload: { userId: 7, totalPos: 10.5 },
    },
    { entity: 'fuel-dip', path: 'fuel-dips', payload: { userId: 7 } },
  ];

  it('queues the records and then the close, in order, and ends the shift', () => {
    shifts.start(7, TILL_1);
    clock = new Date('2026-01-01T16:00:00.000Z');

    const shift = shifts.finish({ clientId: ID_1, writes });

    expect(shift.endTime).toBe('2026-01-01T16:00:00.000Z');
    expect(shifts.current(7)).toBeNull();
    expect(outbox.list().map((e) => e.entity)).toEqual([
      'shift-start',
      'payouts',
      'fuel-dip',
      'shift-close',
    ]);
  });

  it('stamps every record with the shift and the time it ended, and addresses the close by server id', () => {
    shifts.start(7, TILL_1);
    clock = new Date('2026-01-01T16:00:00.000Z');

    shifts.finish({ clientId: ID_1, writes });

    const [, payouts, , close] = outbox.list();
    expect(payouts.payload).toEqual({
      userId: 7,
      totalPos: 10.5,
      shiftClientId: ID_1,
      recordedAt: '2026-01-01T16:00:00.000Z',
    });
    expect(payouts.shiftClientId).toBe(ID_1);
    expect(close).toMatchObject({
      path: 'shifts/{shiftId}/close',
      payload: { endTime: '2026-01-01T16:00:00.000Z' },
    });
  });

  it('does nothing when the shift is already finished', () => {
    shifts.start(7, TILL_1);
    shifts.finish({ clientId: ID_1, writes });
    const queued = outbox.list().length;

    shifts.finish({ clientId: ID_1, writes });

    expect(outbox.list()).toHaveLength(queued);
  });

  it('saves nothing at all when one of the writes cannot be stored', () => {
    shifts.start(7, TILL_1);
    const before = outbox.list().length;

    expect(() =>
      shifts.finish({
        clientId: ID_1,
        writes: [
          writes[0],
          // A circular payload cannot be turned into JSON.
          {
            entity: 'bad',
            path: 'x',
            payload: (() => {
              const o: Record<string, unknown> = {};
              o.self = o;
              return o;
            })(),
          },
        ],
      }),
    ).toThrow();

    expect(outbox.list()).toHaveLength(before);
    expect(shifts.current(7)).not.toBeNull();
  });

  it('refuses an unknown shift', () => {
    expect(() => shifts.finish({ clientId: ID_2, writes: [] })).toThrow(
      'Shift not found',
    );
  });
});

describe('LocalShifts.adopt', () => {
  it('takes over a server shift that already carries a client id without queuing anything', () => {
    const shift = shifts.adopt({
      userId: 7,
      id: 42,
      clientId: ID_2,
      startTime: '2026-01-01T07:00:00.000Z',
    });

    expect(shift).toMatchObject({
      clientId: ID_2,
      id: 42,
      startTime: '2026-01-01T07:00:00.000Z',
    });
    expect(outbox.list()).toHaveLength(0);
  });

  it('gives a shift started before client ids a new one and queues a start so the server records it', () => {
    const shift = shifts.adopt({
      userId: 7,
      id: 42,
      clientId: null,
      startTime: '2026-01-01T07:00:00.000Z',
    });

    expect(shift).toMatchObject({ clientId: ID_1, id: 42 });
    expect(outbox.list()[0]).toMatchObject({
      entity: 'shift-start',
      payload: {
        userId: 7,
        clientId: ID_1,
        startTime: '2026-01-01T07:00:00.000Z',
      },
    });
  });

  it('keeps the shift this device already has open', () => {
    shifts.start(7, TILL_1);

    const shift = shifts.adopt({
      userId: 7,
      id: 42,
      clientId: ID_2,
      startTime: '2026-01-01T07:00:00.000Z',
    });

    expect(shift.clientId).toBe(ID_1);
  });
});

describe('LocalShifts.today', () => {
  const day = {
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-01-02T00:00:00.000Z',
  };

  it('lists the shifts that started in the range, with who owns them', () => {
    shifts.start(7, TILL_1, { userName: 'cash1', role: 'CASHIER' });
    clock = new Date('2026-01-01T16:00:00.000Z');
    shifts.start(8, TILL_2, { userName: 'cash2', role: 'CASHIER' });

    expect(shifts.today(day).map((s) => [s.userName, s.userId, s.id])).toEqual([
      ['cash1', 7, null],
      ['cash2', 8, null],
    ]);
  });

  it('leaves out shifts that started on another day', () => {
    shifts.start(7, TILL_1, { userName: 'cash1', role: 'CASHIER' });

    expect(
      shifts.today({
        from: '2026-01-02T00:00:00.000Z',
        to: '2026-01-03T00:00:00.000Z',
      }),
    ).toEqual([]);
  });

  it('narrows by role', () => {
    shifts.start(7, TILL_1, { userName: 'cash1', role: 'CASHIER' });
    shifts.start(8, TILL_2, { userName: 'mgr1', role: 'MANAGER' });

    expect(
      shifts.today({ ...day, role: 'CASHIER' }).map((s) => s.userName),
    ).toEqual(['cash1']);
  });

  it('includes finished shifts with their end time and, once known, the server id', () => {
    shifts.start(7, TILL_1, { userName: 'cash1', role: 'CASHIER' });
    clock = new Date('2026-01-01T16:00:00.000Z');
    shifts.finish({ clientId: ID_1, writes: [] });
    new ShiftMap(db).set(ID_1, 42);

    expect(shifts.today(day)[0]).toMatchObject({
      endTime: '2026-01-01T16:00:00.000Z',
      id: 42,
    });
  });

  it('names a shift started without an owner from the user remembered on this device, else by number', () => {
    shifts.start(7, TILL_1);
    shifts.start(8, TILL_2);
    db.prepare(
      "INSERT INTO credential (user_id, db_user_id, role, verifier, last_online_at) VALUES ('cash1', 7, 'CASHIER', x'00', '2026-01-01T00:00:00.000Z')",
    ).run();

    const listed = shifts.today({ ...day, role: undefined });
    expect(listed.map((s) => s.userName)).toEqual(['cash1', 'User 8']);
    expect(
      shifts.today({ ...day, role: 'CASHIER' }).map((s) => s.userName),
    ).toEqual(['cash1']);
  });
});

describe('LocalShifts.consolidate', () => {
  it('sums the records saved on this device for the shifts asked for', () => {
    shifts.start(7, TILL_1);
    shifts.finish({
      clientId: ID_1,
      writes: [
        {
          entity: 'credit-totals',
          path: 'credit-totals',
          payload: { creditTerminal: 10.5 },
        },
        {
          entity: 'daily-summary',
          path: 'daily-summary-reports',
          payload: { totalSales: 100 },
        },
        { entity: 'payouts', path: 'payouts', payload: { cashOnHand: 57.75 } },
        { entity: 'fuel', path: 'fuel', payload: { totalSales: 25 } },
      ],
    });

    const result = shifts.consolidate([ID_1]);

    expect(result.creditTotals.creditTerminalCents).toBe(1050);
    expect(result.dailySummary.totalSalesCents).toBe(10_000);
    expect(result.payoutsAndCash.cashOnHandCents).toBe(5775);
    expect(result.fuel.totalSalesCents).toBe(2500);
    expect(result.incompleteClientIds).toEqual([]);
  });

  it('does not count a record the server refused', () => {
    shifts.start(7, TILL_1);
    shifts.finish({
      clientId: ID_1,
      writes: [
        { entity: 'payouts', path: 'payouts', payload: { cashOnHand: 57.75 } },
      ],
    });
    const payouts = outbox.list().find((e) => e.entity === 'payouts');
    outbox.markNeedsAttention(payouts?.id ?? '', 'Refused');

    expect(shifts.consolidate([ID_1]).payoutsAndCash.cashOnHandCents).toBe(0);
  });
});

describe('LocalShifts.saveDay', () => {
  const writes = [
    {
      entity: 'fuel-delivery',
      path: 'fuel-deliveries',
      payload: { userId: 7, businessDate: '2026-01-01', totalCentiLitres: 5 },
    },
    {
      entity: 'fuel-dip',
      path: 'fuel-dips',
      payload: { userId: 7, businessDate: '2026-01-01' },
    },
  ];

  it('queues the records for the user with no shift attached, payloads untouched', () => {
    shifts.saveDay({ userId: 7, writes });

    const queued = outbox.list();
    expect(queued.map((e) => e.path)).toEqual(['fuel-deliveries', 'fuel-dips']);
    expect(
      queued.every((e) => e.userId === 7 && e.shiftClientId === null),
    ).toBe(true);
    expect(queued[0].payload).toEqual(writes[0].payload);
    // It opens and closes nothing.
    expect(shifts.current(7)).toBeNull();
    expect(queued.some((e) => e.entity.startsWith('shift-'))).toBe(false);
  });

  it('queues all of them or none', () => {
    const failing = [
      writes[0],
      { ...writes[1], payload: { notJson: BigInt(1) } },
    ];

    expect(() =>
      shifts.saveDay({ userId: 7, writes: failing as typeof writes }),
    ).toThrow();
    expect(outbox.list()).toHaveLength(0);
  });
});
