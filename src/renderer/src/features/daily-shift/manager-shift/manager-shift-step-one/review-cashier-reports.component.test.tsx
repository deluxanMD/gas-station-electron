import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import {
  APPROVALS,
  CONSOLIDATED,
  stubShiftApi,
  TODAY_SHIFTS,
  FOUR_SHIFTS,
} from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/test-utils';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

async function openManagerFlow(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u3', role: 'MANAGER' })}.sig`;
  useAuthStore.getState().signIn(token);
  await render(<DailyShiftScreen onExit={() => {}} />);
}

describe('Review Cashier Reports window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    useAuthStore.getState().signOut();
    useManagerShiftStore.getState().reset();
    localStorage.clear();
  });

  it("shows today's shifts as cards, with whether each is approved", async () => {
    stubShiftApi({
      shifts: Response.json({ data: FOUR_SHIFTS }),
      approvals: Response.json({ data: APPROVALS }),
    });
    await openManagerFlow();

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
    await openManagerFlow();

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
      useManagerShiftStore.getState().reviewedShifts.map((r) => r.shiftId),
    ).toEqual([11, 12, 15, 16]);
  });

  it('always shows two tills, assigned or not, and adds the rest with Add till', async () => {
    stubShiftApi({
      shifts: Response.json({
        data: TODAY_SHIFTS.map((shift) => ({ ...shift, assignedTill: null })),
      }),
    });
    await openManagerFlow();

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
    await openManagerFlow();

    await expect
      .element(page.getByRole('columnheader', { name: 'Till 2' }))
      .toBeVisible();
  });

  it('needs a till on a shift before Next', async () => {
    stubShiftApi({ shifts: Response.json({ data: [] }) });
    await openManagerFlow();
    await page.getByRole('button', { name: 'Next' }).click();

    await expect
      .element(page.getByText('Assign a till to every shift before Next.'))
      .toBeVisible();
    await expect.element(page.getByText(/Step 1 of/)).toBeVisible();
  });

  it('says so when no cashier has a shift today', async () => {
    stubShiftApi({ shifts: Response.json({ data: [] }) });
    await openManagerFlow();

    await expect
      .element(page.getByText('No submitted shifts today yet.'))
      .toBeVisible();
  });

  it('shows the error and retries the load of the shifts', async () => {
    stubShiftApi({
      shifts: Response.json({ message: 'Database down' }, { status: 500 }),
    });
    await openManagerFlow();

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
    await openManagerFlow();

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
    await openManagerFlow();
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
    await openManagerFlow();
    await expect
      .element(page.getByRole('button', { name: 'View Shift 1' }))
      .toBeVisible();

    await expect.element(page.getByText('Shift not found')).toBeVisible();
    await expect.element(page.getByRole('table')).not.toBeInTheDocument();
  });
});
