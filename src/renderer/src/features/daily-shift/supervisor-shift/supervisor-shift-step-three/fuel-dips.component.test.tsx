import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { stubShiftApi } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/test-utils';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { DIP_PRODUCTS } from './constants';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

async function openDipsStep(): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u2', role: 'SUPERVISOR' })}.sig`;
  useAuthStore.getState().signIn(token, 7);
  stubShiftApi();
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);
  await expect
    .element(page.getByRole('button', { name: 'View Shift 1' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
}

describe('Add Fuel Dips window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useSupervisorShiftStore.setState({
      selectedShiftIds: [],
      drafts: { fuelDelivery: null, fuelDips: null },
      showErrors: false,
      fuelDelivery: null,
      fuelDips: null,
    });
    localStorage.clear();
  });

  it('lets Next move on with nothing entered; the finish asks for the dips', async () => {
    await openDipsStep();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();
    expect(useSupervisorShiftStore.getState().fuelDips).toBeNull();

    await page.getByRole('button', { name: 'Finish' }).click();
    await expect
      .element(page.getByText('Fix these before saving and closing:'))
      .toBeVisible();
    await page.getByRole('button', { name: 'Add Fuel Dips' }).click();

    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
    await expect.element(page.getByText('Required').first()).toBeVisible();
  });

  it('keeps what is typed and moves on', async () => {
    await openDipsStep();
    await page.getByLabelText('Date').fill('2026-11-09');
    await page.getByLabelText('Time').fill('22:15');
    for (const product of DIP_PRODUCTS) {
      await page.getByLabelText(`${product} TC volume`).fill('10000.5');
      await page.getByLabelText(`${product} 90% ullage`).fill('2500');
    }
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();
    expect(useSupervisorShiftStore.getState().drafts.fuelDips).toEqual({
      date: '2026-11-09',
      time: '22:15',
      products: DIP_PRODUCTS.map(() => ({
        tcVolume: '10000.5',
        ullage90: '2500',
      })),
    });
  });
});
