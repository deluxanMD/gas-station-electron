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

async function openStepThree(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role: 'CASHIER' })}.sig`;
  useAuthStore.getState().signIn(token, 4);
  seedOpenShift({ id: 7 });
  await render(<DailyShiftScreen onExit={() => {}} />);

  await page.getByLabelText('Credit Totals - Terminal').fill('1');
  await page.getByLabelText('Credit Totals - Host').fill('1');
  await page.getByLabelText('Debit - Terminal').fill('1');
  await page.getByLabelText('Fleet').fill('1');
  await page.getByLabelText('SV Redemption').fill('1');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 2 of 4')).toBeVisible();

  await page.getByLabelText('BIODIESEL volume').fill('1');
  await page.getByLabelText('BIODIESEL total').fill('1');
  await page.getByLabelText('REG-87 volume').fill('1');
  await page.getByLabelText('REG-87 total').fill('1');
  await page.getByLabelText('EXTRA-89 volume').fill('1');
  await page.getByLabelText('EXTRA-89 total').fill('1');
  await page.getByLabelText('SUPR-91 volume').fill('1');
  await page.getByLabelText('SUPR-91 total').fill('1');
  await page.getByLabelText('PLUS-93 volume').fill('1');
  await page.getByLabelText('PLUS-93 total').fill('1');
  await page.getByLabelText('Total volume').fill('5');
  await page.getByLabelText('Total sales').fill('5');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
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
    useCashierShiftStore.setState({
      creditTotals: null,
      fuel: null,
      dailySummary: null,
      cashClose: null,
    });
    localStorage.clear();
  });

  it('asks to verify when the parts do not add up to Total Sales', async () => {
    await openStepThree();
    await fillSummary('999');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText(/Please verify/)).toBeVisible();
    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
  });

  it('prefills the shift number with the shift id', async () => {
    await openStepThree();
    await expect.element(page.getByLabelText('Shift Number')).toHaveValue('7');
  });

  it('requires a reason when the shift number is changed', async () => {
    await openStepThree();
    await fillSummary('157.48');
    await page.getByLabelText('Shift Number').fill('8');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText(/Give a reason/)).toBeVisible();
    await page.getByLabelText('Reason for Change').fill('Missed shift');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();
  });

  it('saves the summary as cents and moves on', async () => {
    await openStepThree();
    await fillSummary('157.48');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();
    expect(useCashierShiftStore.getState().dailySummary).toEqual({
      dayEndDate: '2026-11-09',
      dayEndTime: '23:30',
      shiftNumber: 7,
      shiftChangeReason: '',
      fuelSalesCents: 10_000,
      itemSalesCents: 5000,
      gstCents: 750,
      hstCents: 0,
      pennyRoundingCents: -2,
      totalSalesCents: 15_748,
    });
  });
});
