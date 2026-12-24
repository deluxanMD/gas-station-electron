import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { resetShiftStore } from '@/features/shift/test-utils';
import { useAuthStore } from '@/features/auth/auth-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { LOTTO_INPUT_ROWS } from '@/features/daily-shift/manager-shift/manager-shift-step-four/constants';
import { SCRATCH_DENOMINATIONS } from '@/features/daily-shift/manager-shift/manager-shift-step-three/constants';
import { stubManagerShiftApi } from '@/features/daily-shift/manager-shift/test-utils';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

async function openLottoStep(
  stub: Parameters<typeof stubManagerShiftApi>[0] = {},
): Promise<ReturnType<typeof stubManagerShiftApi>> {
  const fetchMock = stubManagerShiftApi(stub);
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u3', role: 'MANAGER' })}.sig`;
  useAuthStore.getState().signIn(token, 3);
  await render(<DailyShiftScreen onExit={() => {}} />);
  await expect
    .element(page.getByRole('button', { name: 'View Shift 1' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  for (const denomination of SCRATCH_DENOMINATIONS) {
    await page.getByLabelText(`$${denomination} close`).fill('0');
    await page.getByLabelText(`$${denomination} activations`).fill('0');
  }
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 4 of 5')).toBeVisible();
  return fetchMock;
}

// Next never checks a step; the last step's Post and Close does, and lists the steps to fix.
async function postAndOpenLottoProblems(): Promise<void> {
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 5 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Post and Close' }).click();
  await expect
    .element(page.getByText('Fix these before saving and closing:'))
    .toBeVisible();
  await page.getByRole('button', { name: 'Lotto Reports' }).click();
  await expect.element(page.getByText('Step 4 of 5')).toBeVisible();
}

describe('Lotto Reports window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useManagerShiftStore.getState().reset();
    localStorage.clear();
  });

  it('lets the manager continue with no slips entered', async () => {
    await openLottoStep();
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 5 of 5')).toBeVisible();
  });

  it('adds a full day column for each midnight since the last report', async () => {
    const amounts = Object.fromEntries(
      LOTTO_INPUT_ROWS.map((key) => [key, 0]),
    ) as Record<string, number>;
    amounts.onlineNetSales = 30_000;
    await openLottoStep({
      lottoLatest: Response.json({
        data: { amounts, reportDate: '2026-12-20', reportTime: '22:00' },
      }),
    });
    await expect
      .element(page.getByTestId('lotto-last-date'))
      .toHaveTextContent('2026-12-20');

    await page
      .getByLabelText('Last OLG Report Date & Time')
      .fill('2026-12-22T21:00');
    await page
      .getByLabelText('On-Line Products Net Sales - 2026-12-20')
      .fill('500');
    await page
      .getByLabelText('On-Line Products Net Sales - 2026-12-21')
      .fill('400');
    await page
      .getByLabelText('On-Line Products Net Sales - Day end')
      .fill('100');

    await expect
      .element(page.getByTestId('lotto-day-end-date'))
      .toHaveTextContent('2026-12-22');
    await expect
      .element(page.getByTestId('lotto-net-netOnline'))
      .toHaveTextContent('700.00');
  });

  it('flags a malformed amount only when posting', async () => {
    await openLottoStep();
    await page.getByLabelText('Sports Proline - Day end').fill('12.345');

    await postAndOpenLottoProblems();
    await expect.element(page.getByText(/Enter an amount like/)).toBeVisible();
  });

  it('calculates the subtotals and the Net Terminal', async () => {
    await openLottoStep();
    await page
      .getByLabelText('On-Line Products Net Sales - Day end')
      .fill('1000');
    await page
      .getByLabelText('On-Line Products Cash Redem - Day end')
      .fill('200');
    await page.getByLabelText('Sports Proline - Day end').fill('300');
    await page.getByLabelText('Sports Voids - Day end').fill('50');
    await page.getByLabelText('Gift Card Sales Sales - Day end').fill('100');
    await page
      .getByLabelText('Instant Products Cash Redem - Day end')
      .fill('120');

    // Online 800 + Sports 250 + Gift Card 100 - Instant redemptions 120.
    await expect
      .element(page.getByTestId('lotto-dayEnd-netOnline'))
      .toHaveTextContent('800.00');
    await expect
      .element(page.getByTestId('lotto-dayEnd-netSports'))
      .toHaveTextContent('250.00');
    await expect
      .element(page.getByTestId('lotto-net-netTerminal'))
      .toHaveTextContent('1030.00');

    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 5 of 5')).toBeVisible();
  });

  it('shows the previous day figures from the API and nets against them', async () => {
    const amounts = Object.fromEntries(
      LOTTO_INPUT_ROWS.map((key) => [key, 0]),
    ) as Record<string, number>;
    amounts.onlineNetSales = 50_000;
    await openLottoStep({
      lottoLatest: Response.json({
        data: { amounts, reportDate: null, reportTime: null },
      }),
    });

    await page
      .getByLabelText('On-Line Products Net Sales - Day end')
      .fill('1000');
    // Day end 1000.00 less the previous day's 500.00.
    await expect
      .element(page.getByTestId('lotto-net-netOnline'))
      .toHaveTextContent('500.00');
  });

  it('cannot be posted until the previous day figures load; Retry loads them', async () => {
    await openLottoStep({
      lottoLatest: Response.json({ message: 'Database down' }, { status: 500 }),
    });
    await expect.element(page.getByText('Database down')).toBeVisible();

    await postAndOpenLottoProblems();
    await expect
      .element(page.getByText(/previous day's figures have not loaded/))
      .toBeVisible();

    stubManagerShiftApi();
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect
      .element(page.getByText('Database down'))
      .not.toBeInTheDocument();
    await expect
      .poll(() => useManagerShiftStore.getState().lottoPreviousDay)
      .not.toBeNull();
  });

  it('keeps the values and posts nothing on Next', async () => {
    const fetchMock = await openLottoStep();
    await page
      .getByLabelText('On-Line Products Net Sales - Day end')
      .fill('1000.50');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 5 of 5')).toBeVisible();

    const rows = useManagerShiftStore.getState().drafts.lottoReports?.rows;
    expect(rows?.onlineNetSales.dayEnd).toBe('1000.50');
    // Posted together with the other reports by "Post and Close".
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          init?.method === 'POST' &&
          !String(url).endsWith('/shifts/consolidated'),
      ),
    ).toBe(false);
  });
});
