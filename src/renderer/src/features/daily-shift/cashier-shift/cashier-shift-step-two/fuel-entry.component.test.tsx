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

async function openFuelStep(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role: 'CASHIER' })}.sig`;
  useAuthStore.getState().signIn(token, 4);
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);

  await page.getByLabelText('Credit Totals - Terminal').fill('1');
  await page.getByLabelText('Credit Totals - Host').fill('1');
  await page.getByLabelText('Debit - Terminal').fill('1');
  await page.getByLabelText('Fleet').fill('1');
  await page.getByLabelText('SV Redemption').fill('1');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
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
    useCashierShiftStore.setState({
      creditTotals: null,
      fuel: null,
      dailySummary: null,
      cashClose: null,
    });
    localStorage.clear();
  });

  it('asks to recheck when Total Volume is not the sum of the grades', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('499.99');
    await page.getByLabelText('Total sales').fill('751.25');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText(/Please recheck/)).toBeVisible();
    await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
  });

  it('asks to recheck when Total Sales is not the sum of the grades', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('500');
    await page.getByLabelText('Total sales').fill('751.24');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText(/Please recheck/)).toBeVisible();
    await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
  });

  it('requires every grade volume and total', async () => {
    await openFuelStep();
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Required').first()).toBeVisible();
    expect(useCashierShiftStore.getState().fuel).toBeNull();
  });

  it('saves the fuel entries and moves on', async () => {
    await openFuelStep();
    await fillGrades();
    await page.getByLabelText('Total volume').fill('500');
    await page.getByLabelText('Total sales').fill('751.25');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
    expect(useCashierShiftStore.getState().fuel).toEqual({
      grades: FUEL_GRADES.map((grade) => ({
        grade,
        volumeCentiLitres: 10_000,
        totalCents: 15_025,
      })),
      totalVolumeCentiLitres: 50_000,
      totalSalesCents: 75_125,
    });
  });
});
