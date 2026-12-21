import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

// The summary is the second step; nothing in the first stops the cashier.
async function openSummary(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role: 'CASHIER' })}.sig`;
  useAuthStore.getState().signIn(token, 4);
  seedOpenShift({ id: 7 });
  await render(<DailyShiftScreen onExit={() => {}} />);

  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
}

async function fillSummary(totalSales: string): Promise<void> {
  await page.getByLabelText('Day End Date').fill('2026-11-09');
  await page.getByLabelText('Day End Time (AM/PM)').fill('23:30');
  await page.getByLabelText('Fuel Sales').fill('100');
  await page.getByLabelText('Item Sales').fill('50');
  await page.getByLabelText('GST').fill('7.50');
  await page.getByLabelText('HST').fill('0');
  await page.getByLabelText('Penny Rounding').fill('-0.02');
  await page.getByLabelText('Total Sales').fill(totalSales);
}

describe('Daily Summary window (real browser)', () => {
  afterEach(() => {
    resetShiftStore();
    useAuthStore.getState().signOut();
    useCashierShiftStore.getState().resetShift();
    localStorage.clear();
  });

  it('lets the cashier move on when the parts do not add up to Total Sales', async () => {
    await openSummary();
    await fillSummary('999');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
  });

  it('prefills the shift number with the shift id', async () => {
    await openSummary();
    await expect.element(page.getByLabelText('Shift Number')).toHaveValue('7');
  });

  it('lets the cashier move on with nothing else entered and keeps what was typed', async () => {
    await openSummary();
    await page.getByLabelText('Shift Number').fill('8');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect.element(page.getByLabelText('Shift Number')).toHaveValue('8');
  });
});
