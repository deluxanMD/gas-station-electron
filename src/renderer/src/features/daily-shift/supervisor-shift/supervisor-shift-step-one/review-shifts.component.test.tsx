import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import {
  APPROVALS,
  CONSOLIDATED,
  stubShiftApi,
  FOUR_SHIFTS,
  TODAY_SHIFTS,
} from './test-utils';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

async function openSupervisorFlow(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u2', role: 'SUPERVISOR' })}.sig`;
  useAuthStore.getState().signIn(token, 2);
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);
}

describe('Review Shifts window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useSupervisorShiftStore.setState({
      reviewedShifts: [],
      selectedShiftIds: [],
      consolidated: null,
    });
    localStorage.clear();
  });

  it("shows today's shifts as cards, with whether each is approved", async () => {
    stubShiftApi({
      shifts: Response.json({ data: FOUR_SHIFTS }),
      approvals: Response.json({ data: APPROVALS }),
    });
    await openSupervisorFlow();

    const first = page.getByRole('group', { name: 'Shift 1' });
    await vi.waitFor(() =>
      expect(first.element().textContent).toContain('by demo_supervisor'),
    );
    await expect
      .element(page.getByRole('group', { name: 'Shift 4' }))
      .toBeVisible();
    await expect.element(page.getByRole('checkbox')).not.toBeInTheDocument();
  });

  it('shows every submitted shift in one table, with nothing to select', async () => {
    const fetchMock = stubShiftApi({
      shifts: Response.json({ data: FOUR_SHIFTS }),
    });
    await openSupervisorFlow();

    await expect
      .element(page.getByRole('columnheader', { name: /Till 2/ }))
      .toBeVisible();
    await expect
      .element(page.getByRole('columnheader', { name: /^Total/ }))
      .toBeVisible();
    await expect.element(page.getByRole('radio')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/shifts\/consolidated$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ shiftIds: [11, 12, 15, 16] }),
      }),
    );
    expect(
      useSupervisorShiftStore.getState().reviewedShifts.map((r) => r.shiftId),
    ).toEqual([11, 12, 15, 16]);
  });

  it('always shows two tills, assigned or not, and adds the rest with Add till', async () => {
    stubShiftApi({
      shifts: Response.json({
        data: TODAY_SHIFTS.map((shift) => ({ ...shift, assignedTill: null })),
      }),
    });
    await openSupervisorFlow();

    await expect
      .element(page.getByRole('columnheader', { name: 'Till 2' }))
      .toBeVisible();
    await expect
      .element(page.getByRole('columnheader', { name: 'Till 3' }))
      .not.toBeInTheDocument();

    const addTill = page.getByRole('button', { name: 'Add till' });
    const addBox = addTill.element().getBoundingClientRect();
    const tableBox = page.getByRole('table').element().getBoundingClientRect();
    expect(addBox.bottom).toBeLessThanOrEqual(tableBox.top);

    await addTill.click();
    await addTill.click();
    await expect
      .element(page.getByRole('columnheader', { name: 'Till 4' }))
      .toBeVisible();
    await expect.element(addTill).toBeDisabled();
  });

  it('shows the table even with no submitted shift', async () => {
    stubShiftApi({ shifts: Response.json({ data: [] }) });
    await openSupervisorFlow();

    await expect
      .element(page.getByRole('columnheader', { name: 'Till 2' }))
      .toBeVisible();
  });

  it('says so when no cashier has a shift today', async () => {
    stubShiftApi({ shifts: Response.json({ data: [] }) });
    await openSupervisorFlow();

    await expect
      .element(page.getByText('No submitted shifts today yet.'))
      .toBeVisible();
  });

  it('shows the error and retries the load of the shifts', async () => {
    stubShiftApi({
      shifts: Response.json({ message: 'Database down' }, { status: 500 }),
    });
    await openSupervisorFlow();

    await expect.element(page.getByText('Database down')).toBeVisible();

    stubShiftApi();
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect
      .element(page.getByRole('group', { name: 'Shift 1' }))
      .toBeVisible();
  });

  it('still reviews when the approval status cannot be read', async () => {
    stubShiftApi({
      approvals: Response.json({ message: 'Nope' }, { status: 500 }),
    });
    await openSupervisorFlow();

    // const card = page.getByRole('group', { name: 'Shift 1' });
    // await vi.waitFor(() =>
    //   expect(card.element().textContent).toContain('Status unavailable'),
    // );
    await expect
      .element(page.getByRole('button', { name: 'View Shift 1' }))
      .toBeVisible();
    await expect.element(page.getByRole('table')).toBeVisible();
  });

  it('warns about shifts missing cashier records', async () => {
    stubShiftApi({
      consolidated: Response.json({
        data: { ...CONSOLIDATED, incompleteShiftIds: [12] },
      }),
    });
    await openSupervisorFlow();
    await expect
      .element(page.getByRole('button', { name: 'View Shift 1' }))
      .toBeVisible();

    await expect
      .element(page.getByText(/1 submitted shift\(s\) are missing/))
      .toBeVisible();
  });

  it('shows the error when the values cannot be loaded', async () => {
    stubShiftApi({
      consolidated: Response.json(
        { message: 'Shift not found' },
        { status: 404 },
      ),
    });
    await openSupervisorFlow();
    await expect
      .element(page.getByRole('button', { name: 'View Shift 1' }))
      .toBeVisible();

    await expect.element(page.getByText('Shift not found')).toBeVisible();
    await expect.element(page.getByRole('table')).not.toBeInTheDocument();
  });

  it('gives a shift one of the tills, even one another shift has', async () => {
    const waiting = { ...TODAY_SHIFTS[0], id: 21, assignedTill: null };
    const fetchMock = stubShiftApi({
      shifts: Response.json({ data: [...TODAY_SHIFTS, waiting] }),
    });
    await openSupervisorFlow();

    await page
      .getByRole('button', { name: 'Assign a till to Shift 2' })
      .click();
    const tills = page.getByRole('list', { name: 'Tills for Shift 2' });
    await expect.element(tills.getByRole('button').nth(3)).toBeVisible();
    expect(tills.getByRole('button').elements()).toHaveLength(4);
    await tills.getByRole('button', { name: 'Till 1' }).click();

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/shifts\/21\/till$/),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ tillNumber: 1 }),
        }),
      ),
    );
  });

  it('shows a card only for a submitted shift', async () => {
    const open = { ...TODAY_SHIFTS[0], id: 22, endTime: null };
    stubShiftApi({
      shifts: Response.json({ data: [...TODAY_SHIFTS, open] }),
    });
    await openSupervisorFlow();

    await expect
      .element(page.getByRole('group', { name: 'Shift 2' }))
      .toBeVisible();
    await expect
      .element(page.getByRole('group', { name: 'Shift 3' }))
      .not.toBeInTheDocument();
  });

  it('takes the till off a shift, but not off an approved one', async () => {
    const fetchMock = stubShiftApi({
      approvals: Response.json({ data: APPROVALS }),
    });
    await openSupervisorFlow();

    await page
      .getByRole('button', { name: 'Remove Till 2 from Shift 2' })
      .click();
    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/shifts\/12\/till$/),
        expect.objectContaining({ body: JSON.stringify({ tillNumber: null }) }),
      ),
    );
    await expect
      .element(page.getByRole('button', { name: 'Remove Till 1 from Shift 1' }))
      .not.toBeInTheDocument();
  });

  it('needs a till on every shift before Next', async () => {
    const waiting = { ...TODAY_SHIFTS[0], id: 21, assignedTill: null };
    stubShiftApi({
      shifts: Response.json({ data: [...TODAY_SHIFTS, waiting] }),
    });
    await openSupervisorFlow();
    await expect
      .element(page.getByRole('group', { name: 'Shift 3' }))
      .toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();

    await expect
      .element(page.getByText('Assign a till to every shift before Next.'))
      .toBeVisible();
  });

  it('opens the shift in a popup with what was entered on it', async () => {
    stubShiftApi();
    await openSupervisorFlow();

    await page.getByRole('button', { name: 'View Shift 1' }).click();

    const dialog = page.getByRole('dialog', { name: 'Shift 1' });
    await expect
      .element(dialog.getByRole('columnheader', { name: /Till 1 cashier1/ }))
      .toBeVisible();

    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });
});
