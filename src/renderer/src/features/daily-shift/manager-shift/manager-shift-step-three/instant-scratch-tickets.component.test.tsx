import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { resetShiftStore } from '@/features/shift/test-utils';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { SCRATCH_DENOMINATIONS } from './constants';
import { useScratchDenominationsStore } from '@/features/daily-shift/manager-shift/scratch-denominations-store';
import { stubManagerShiftApi } from '@/features/daily-shift/manager-shift/test-utils';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

// The manager has no shift: the sheet number is the slot picked in step 1.
async function openScratchStep(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u3', role: 'MANAGER' })}.sig`;
  useAuthStore.getState().signIn(token, 3);
  await render(<DailyShiftScreen onExit={() => {}} />);
  await expect
    .element(page.getByRole('button', { name: 'View Shift 1' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 3 of 5')).toBeVisible();
}

// Next never checks a step; the last step's Post and Close does, and lists the steps to fix.
async function postAndOpenScratchProblems(): Promise<void> {
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 5 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Post and Close' }).click();
  await expect
    .element(page.getByText('Fix these before saving and closing:'))
    .toBeVisible();
  await page.getByRole('button', { name: 'Instant Scratch Tickets' }).click();
  await expect.element(page.getByText('Step 3 of 5')).toBeVisible();
}

async function fillAllRows(close: string, activations: string): Promise<void> {
  for (const denomination of SCRATCH_DENOMINATIONS) {
    await page.getByLabelText(`$${denomination} close`).fill(close);
    await page.getByLabelText(`$${denomination} activations`).fill(activations);
  }
}

describe('Instant Scratch Tickets window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useManagerShiftStore.getState().reset();
    useScratchDenominationsStore
      .getState()
      .setVisible([...SCRATCH_DENOMINATIONS]);
    localStorage.clear();
  });

  it('does not check on Next; posting lists the step with the missing counts', async () => {
    stubManagerShiftApi();
    await openScratchStep();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 5')).toBeVisible();
    expect(useManagerShiftStore.getState().scratchTickets).toBeNull();
    await page.getByRole('button', { name: 'Back' }).click();

    await postAndOpenScratchProblems();
    await expect
      .element(page.getByText(/Enter a whole number/).first())
      .toBeVisible();
  });

  it('flags a Close above Open + Activations only when posting', async () => {
    stubManagerShiftApi();
    await openScratchStep();
    await fillAllRows('0', '0');
    await page.getByLabelText('$5 close').fill('3');

    await postAndOpenScratchProblems();
    await expect
      .element(page.getByText('Close cannot be more than Open + Activations'))
      .toBeVisible();
  });

  it('calculates Sold and Amount, keeps the values and moves on', async () => {
    const fetchMock = stubManagerShiftApi();
    await openScratchStep();
    await fillAllRows('0', '0');
    // Open 10 + 5 activated - 3 left = 12 sold; 12 x $5 = $60.
    await page.getByLabelText('$5 open').fill('10');
    await page.getByLabelText('$5 activations').fill('5');
    await page.getByLabelText('$5 close').fill('3');

    await expect.element(page.getByTestId('sold-5')).toHaveTextContent('12');
    await expect
      .element(page.getByTestId('amount-5'))
      .toHaveTextContent('60.00');
    await expect
      .element(page.getByTestId('total-amount'))
      .toHaveTextContent('60.00');

    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 5')).toBeVisible();

    // The typed text is kept as it is; it becomes figures when the day is posted.
    const saved = useManagerShiftStore.getState().drafts.scratchTickets;
    expect(saved?.shiftNumber).toBe('2');
    expect(saved?.rows[SCRATCH_DENOMINATIONS.indexOf(5)]).toEqual({
      open: '10',
      close: '3',
      activations: '5',
    });
    // Nothing is posted until "Post and Close" on the last step.
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          init?.method === 'POST' &&
          !String(url).endsWith('/shifts/consolidated'),
      ),
    ).toBe(false);
  });

  it('does not show the shift number', async () => {
    stubManagerShiftApi();
    await openScratchStep();

    expect(page.getByText('Shift #').elements()).toHaveLength(0);
    // Still kept with the sheet, which is saved under it.
    await page.getByLabelText('$5 close').fill('0');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 5')).toBeVisible();
    expect(
      useManagerShiftStore.getState().drafts.scratchTickets?.shiftNumber,
    ).toBe('2');
  });

  it('shows only the bills the manager chose, and totals only those', async () => {
    useScratchDenominationsStore.getState().setVisible([5, 10]);
    stubManagerShiftApi();
    await openScratchStep();

    await expect.element(page.getByLabelText('$5 close')).toBeVisible();
    await expect.element(page.getByLabelText('$10 close')).toBeVisible();
    expect(page.getByLabelText('$1 close').elements()).toHaveLength(0);

    await page.getByLabelText('$5 close').fill('3');
    await page.getByLabelText('$5 activations').fill('5');
    await page.getByLabelText('$5 open').fill('10');
    await page.getByLabelText('$10 close').fill('0');
    await page.getByLabelText('$10 activations').fill('0');
    await expect
      .element(page.getByTestId('total-amount'))
      .toHaveTextContent('60.00');

    // The hidden bills do not block posting.
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 5 of 5')).toBeVisible();
  });

  it('prefills Open from the previous report', async () => {
    stubManagerShiftApi({
      scratchLatest: Response.json({
        data: {
          id: 4,
          shiftNumber: 1,
          businessDate: '2026-11-13',
          totalAmountCents: 0,
          lines: [
            {
              denomination: 5,
              openCount: 10,
              closeCount: 7,
              activationsCount: 0,
              soldCount: 3,
              amountCents: 1500,
            },
          ],
        },
      }),
    });
    await openScratchStep();

    await expect.element(page.getByLabelText('$5 open')).toHaveValue('7');
    await expect.element(page.getByLabelText('$10 open')).toHaveValue('0');
  });
});
