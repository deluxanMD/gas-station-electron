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
  THREE_TILLS,
  TWO_SLOTS,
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
      shifts: Response.json({ data: TWO_SLOTS }),
      approvals: Response.json({ data: APPROVALS }),
    });
    await openManagerFlow();

    const first = page.getByRole('radio', { name: /Shift 1/ });
    const second = page.getByRole('radio', { name: /Shift 2/ });
    await vi.waitFor(() =>
      expect(first.element().textContent).toContain('Approved'),
    );
    await vi.waitFor(() =>
      expect(first.element().textContent).toContain('by demo_supervisor'),
    );
    await vi.waitFor(() =>
      expect(second.element().textContent).toContain('Not approved'),
    );
    await expect.element(page.getByRole('checkbox')).not.toBeInTheDocument();
    // Nothing is reviewed until one is picked.
    await expect.element(page.getByRole('table')).not.toBeInTheDocument();
  });

  it('reviews one shift at a time: two tills and their accumulated values', async () => {
    const fetchMock = stubShiftApi({
      shifts: Response.json({ data: TWO_SLOTS }),
    });
    await openManagerFlow();

    const first = page.getByRole('radio', { name: /Shift 1/ });
    const second = page.getByRole('radio', { name: /Shift 2/ });
    await first.click();

    await expect
      .element(page.getByRole('columnheader', { name: /Till 2/ }))
      .toBeVisible();
    await expect
      .element(page.getByRole('columnheader', { name: /Accumulated/ }))
      .toBeVisible();
    await expect
      .element(
        page
          .getByRole('row', { name: /Cash on Hand/ })
          .getByRole('cell')
          .last(),
      )
      .toHaveTextContent('57.73');
    await expect.element(first).toHaveAttribute('aria-checked', 'true');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/shifts\/consolidated$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ shiftIds: [11, 12] }),
      }),
    );
    expect(useManagerShiftStore.getState().selectedSlot).toEqual({
      businessDate: '2026-11-09',
      slotNumber: 1,
    });
    expect(useManagerShiftStore.getState().selectedShiftIds).toEqual([
      '11',
      '12',
    ]);

    // Picking another shift replaces the first: only one is ever selected.
    await second.click();
    await expect.element(second).toHaveAttribute('aria-checked', 'true');
    await expect.element(first).toHaveAttribute('aria-checked', 'false');
    await vi.waitFor(() =>
      expect(useManagerShiftStore.getState().selectedShiftIds).toEqual([
        '15',
        '16',
      ]),
    );
  });

  it('shows two tills first and reveals the rest with Add till at the top', async () => {
    stubShiftApi({ shifts: Response.json({ data: THREE_TILLS }) });
    await openManagerFlow();
    await page.getByRole('radio', { name: /Shift 1/ }).click();

    await expect
      .element(page.getByRole('columnheader', { name: /Till 2/ }))
      .toBeVisible();
    await expect
      .element(page.getByRole('columnheader', { name: /Till 3/ }))
      .not.toBeInTheDocument();

    const addTill = page.getByRole('button', { name: 'Add till' });
    const addBox = addTill.element().getBoundingClientRect();
    const tableBox = page.getByRole('table').element().getBoundingClientRect();
    expect(addBox.bottom).toBeLessThanOrEqual(tableBox.top);

    await addTill.click();
    await expect
      .element(page.getByRole('columnheader', { name: /Till 3/ }))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Add till' }))
      .not.toBeInTheDocument();
  });

  it('offers no Add till with fewer than three tills', async () => {
    stubShiftApi();
    await openManagerFlow();
    await page.getByRole('radio', { name: /Shift 1/ }).click();

    await expect
      .element(page.getByRole('columnheader', { name: /Till 2/ }))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Add till' }))
      .not.toBeInTheDocument();
  });

  it('needs a shift to be picked before Next', async () => {
    stubShiftApi();
    await openManagerFlow();

    await page.getByRole('button', { name: 'Next' }).click();
    await expect
      .element(page.getByText('Select a shift to review before Next.'))
      .toBeVisible();
    await expect.element(page.getByText(/Step 1 of/)).toBeVisible();
  });

  it('says so when no cashier has a shift today', async () => {
    stubShiftApi({ shifts: Response.json({ data: [] }) });
    await openManagerFlow();

    await expect
      .element(page.getByText('No cashier shifts today yet.'))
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
      .element(page.getByRole('radio', { name: /Shift 1/ }))
      .toBeVisible();
  });

  it('still reviews when the approval status cannot be read', async () => {
    stubShiftApi({
      approvals: Response.json({ message: 'Nope' }, { status: 500 }),
    });
    await openManagerFlow();

    const card = page.getByRole('radio', { name: /Shift 1/ });
    await vi.waitFor(() =>
      expect(card.element().textContent).toContain('Status unavailable'),
    );
    await page.getByRole('radio', { name: /Shift 1/ }).click();
    await expect.element(page.getByRole('table')).toBeVisible();
  });

  it('warns about shifts missing cashier records', async () => {
    stubShiftApi({
      consolidated: Response.json({
        data: { ...CONSOLIDATED, incompleteShiftIds: [12] },
      }),
    });
    await openManagerFlow();
    await page.getByRole('radio', { name: /Shift 1/ }).click();

    await expect
      .element(page.getByText(/1 selected shift\(s\) are missing/))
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
    await page.getByRole('radio', { name: /Shift 1/ }).click();

    await expect.element(page.getByText('Shift not found')).toBeVisible();
    await expect.element(page.getByRole('table')).not.toBeInTheDocument();
  });
});
