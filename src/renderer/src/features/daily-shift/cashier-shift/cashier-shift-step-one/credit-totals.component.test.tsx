import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

function signInAsCashier(): void {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role: 'CASHIER' })}.sig`;
  useAuthStore.getState().signIn(token);
}

describe('Credit Totals window (real browser)', () => {
  afterEach(() => {
    useAuthStore.getState().signOut();
    useCashierShiftStore.getState().resetShift();
    localStorage.clear();
  });

  it('lets the cashier move on with nothing entered', async () => {
    signInAsCashier();
    await render(<DailyShiftScreen onExit={() => {}} />);

    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
    expect(page.getByText('Required').elements()).toHaveLength(0);
  });

  it('lets the cashier move on with an invalid amount and keeps it as typed', async () => {
    signInAsCashier();
    await render(<DailyShiftScreen onExit={() => {}} />);

    await page.getByLabelText('Fleet').fill('abc');
    await page.getByLabelText('SV Redemption').fill('3.07');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 2 of 4')).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect.element(page.getByLabelText('Fleet')).toHaveValue('abc');
    await expect
      .element(page.getByLabelText('SV Redemption'))
      .toHaveValue('3.07');
    expect(
      page.getByText('Enter an amount like 125.50').elements(),
    ).toHaveLength(0);
  });
});
