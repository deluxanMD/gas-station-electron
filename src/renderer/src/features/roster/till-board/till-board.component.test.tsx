import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { TillBoard } from '@/features/roster/till-board';
import type { TillBoardProps } from '@/features/roster/till-board/types';

const shift = (
  id: number,
  till: number,
  slot: number,
  userName: string,
  endTime: string | null,
): object => ({
  id,
  clientId: null,
  userId: id,
  userName,
  startTime: '2026-12-21T14:00:00.000Z',
  endTime,
  tillNumber: till,
  slotNumber: slot,
  businessDate: '2026-12-21',
});

function stubShifts(shifts: object[]): ReturnType<typeof vi.fn> {
  const fetch = vi.fn(() => Promise.resolve(Response.json({ data: shifts })));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const CASHIERS = [
  { id: 7, userName: 'ann' },
  { id: 8, userName: 'bob' },
];

const board = (
  props: Partial<TillBoardProps> = {},
): ReturnType<typeof render> =>
  render(
    <TillBoard
      date="2026-12-21"
      cashiers={CASHIERS}
      assignments={[]}
      saving={false}
      onAssign={() => {}}
      {...props}
    />,
  );

describe('TillBoard (real browser)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows who works each till and slot, and whether they still are', async () => {
    stubShifts([
      shift(1, 1, 1, 'ann', '2026-12-21T22:00:00.000Z'),
      shift(2, 2, 2, 'bob', null),
    ]);
    await board();

    const table = page.getByRole('table', { name: 'All tills' });
    await expect.element(table.getByText('Worked by ann')).toBeVisible();
    await expect.element(table.getByText('Worked by bob')).toBeVisible();
    await expect.element(table.getByText('Working')).toBeVisible();
    await expect.element(table.getByText('Finished')).toBeVisible();
    // Every other till and slot is an empty cell, not a missing one.
    expect(table.getByText('Not started').elements()).toHaveLength(10);
  });

  it('shows who each till and slot is assigned to', async () => {
    stubShifts([]);
    await board({
      assignments: [
        {
          businessDate: '2026-12-21',
          slotNumber: 2,
          tillNumber: 3,
          userId: 8,
          userName: 'bob',
        },
      ],
    });

    await expect
      .element(page.getByRole('combobox', { name: 'Till 3, slot 2' }))
      .toHaveValue('8');
    await expect
      .element(page.getByRole('combobox', { name: 'Till 1, slot 1' }))
      .toHaveValue('');
  });

  it('puts a cashier on a till and slot, or takes them off', async () => {
    stubShifts([]);
    const onAssign = vi.fn();
    await board({ onAssign });

    await page
      .getByRole('combobox', { name: 'Till 3, slot 2' })
      .selectOptions('7');
    expect(onAssign).toHaveBeenLastCalledWith(2, 3, 7);

    await page
      .getByRole('combobox', { name: 'Till 3, slot 2' })
      .selectOptions('');
    expect(onAssign).toHaveBeenLastCalledWith(2, 3, null);
  });

  it('asks for the cashiers shifts of the chosen day', async () => {
    const fetch = stubShifts([]);
    await board();

    await expect
      .element(page.getByRole('table', { name: 'All tills' }))
      .toBeVisible();
    expect(String(fetch.mock.calls[0][0])).toContain(
      'shifts?date=2026-12-21&role=CASHIER',
    );
  });

  it('says why the tills could not be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          Response.json({ message: 'Database down' }, { status: 500 }),
        ),
      ),
    );
    await board();

    await expect.element(page.getByText('Database down')).toBeVisible();
  });
});
