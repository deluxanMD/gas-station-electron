import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { FUEL_GRADES } from './constants';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

// Fuel is the last step: the cashier reaches it with nothing entered in the others, and none of them stops them.
async function openFuelStep(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role: 'CASHIER' })}.sig`;
  useAuthStore.getState().signIn(token, 4);
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);

  for (let step = 1; step < 4; step += 1) {
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await expect.element(page.getByText('Step 4 of 4')).toBeVisible();
}

// Five grades of 100.00 L each (volume sum 500.00) and 150.25 each (total sum 751.25).
async function fillGrades(): Promise<void> {
  for (const grade of FUEL_GRADES) {
    await page.getByLabelText(`${grade} volume`).fill('100');
    await page.getByLabelText(`${grade} total`).fill('150.25');
  }
}

describe('Fuel window (real browser)', () => {
  afterEach(() => {
    resetShiftStore();
    useAuthStore.getState().signOut();
    useCashierShiftStore.getState().resetShift();
    localStorage.clear();
  });

  it('shows nothing wrong while the totals are being typed', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('499.99');
    await page.getByLabelText('Total sales').fill('751.24');

    expect(page.getByText(/Please recheck/).elements()).toHaveLength(0);
    expect(page.getByText('Required').elements()).toHaveLength(0);
  });

  it('asks to recheck at Save and Close when the totals are not the sum of the grades', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('499.99');
    await page.getByLabelText('Total sales').fill('751.24');
    await page.getByRole('button', { name: 'Save and Close' }).click();

    await expect
      .element(page.getByText('Fix these before saving and closing:'))
      .toBeVisible();
    await expect
      .element(page.getByText(/Please recheck/).first())
      .toBeVisible();
  });

  it('keeps the fuel entries as typed when going back and forward', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('500');
    await page.getByLabelText('Total sales').fill('751.25');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();

    await page.getByRole('button', { name: 'Next' }).click();
    await expect
      .element(page.getByLabelText('REG-87 volume'))
      .toHaveValue('100');
    await expect
      .element(page.getByLabelText('Total sales'))
      .toHaveValue('751.25');
  });
});
