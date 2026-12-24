import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { stubShiftApi } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/test-utils';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

async function openDeliveryStep(): Promise<ReturnType<typeof vi.fn>> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u2', role: 'SUPERVISOR' })}.sig`;
  useAuthStore.getState().signIn(token, 7);
  const fetchMock = stubShiftApi();
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);
  await expect
    .element(page.getByRole('button', { name: 'View Shift 1' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
  return fetchMock;
}

async function fillDelivery(total: string): Promise<void> {
  await page.getByLabelText('Date').fill('2026-11-08');
  await page.getByLabelText('BOL #').fill('BOL-1001');
  await page.getByLabelText('REG').fill('5000');
  await page.getByLabelText('PREM').fill('2000.50');
  await page.getByLabelText('DIESEL').fill('3000');
  await page.getByLabelText('Total', { exact: true }).fill(total);
}

describe('Fuel Delivery window (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useSupervisorShiftStore.setState({
      selectedShiftIds: [],
      drafts: { fuelDelivery: null, fuelDips: null },
      showErrors: false,
      fuelDelivery: null,
    });
    localStorage.clear();
  });

  it('lets the supervisor skip the delivery with Next', async () => {
    const fetchMock = await openDeliveryStep();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
    expect(useSupervisorShiftStore.getState().fuelDelivery).toBeNull();
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).endsWith('/fuel-deliveries'),
      ),
    ).toBe(false);
  });

  it('has no Add Fuel Delivery button', async () => {
    await openDeliveryStep();
    await expect
      .element(page.getByRole('button', { name: 'Add Fuel Delivery' }))
      .not.toBeInTheDocument();
  });

  it('does not check anything on Next; the finish lists the delivery to fix', async () => {
    await openDeliveryStep();
    // The total is not the sum of the grades, which only the final check holds against the supervisor.
    await fillDelivery('10000');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
    expect(useSupervisorShiftStore.getState().fuelDelivery).toBeNull();

    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Finish' }).click();
    await expect
      .element(page.getByText('Fix these before saving and closing:'))
      .toBeVisible();
    await page.getByRole('button', { name: 'Fuel Delivery' }).click();

    await expect.element(page.getByText('Step 2 of 4')).toBeVisible();
    await expect.element(page.getByText(/Please recheck/)).toBeVisible();
  });

  it('keeps what is typed for the final check; Next only moves on', async () => {
    const fetchMock = await openDeliveryStep();
    await fillDelivery('10000.50');
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Step 3 of 4')).toBeVisible();
    expect(useSupervisorShiftStore.getState().drafts.fuelDelivery).toEqual({
      date: '2026-11-08',
      bolNumber: 'BOL-1001',
      reg: '5000',
      prem: '2000.50',
      diesel: '3000',
      total: '10000.50',
    });
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).endsWith('/fuel-deliveries'),
      ),
    ).toBe(false);
  });
});
