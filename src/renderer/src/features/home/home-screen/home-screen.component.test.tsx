import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { ModuleId } from '@/features/auth/types';
import { useAuthStore } from '@/features/auth/auth-store';
import { TILL_COUNT } from '@/features/shift/constants';
import { useShiftStore } from '@/features/shift/shift-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { HomeScreen } from '@/features/home/home-screen';
import { installFakeDevice, uninstallFakeDevice } from '@/test/fake-device';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

function signInAs(role: string): void {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role })}.sig`;
  useAuthStore.getState().signIn(token, 4);
}

async function renderHome(
  onSelectModule: (id: ModuleId) => void = () => {},
): Promise<void> {
  await render(
    <HomeScreen
      userId="u1"
      onSignOut={() => {}}
      onSelectModule={onSelectModule}
    />,
  );
}

async function pickTillAndSlot(till: number, slot: number): Promise<void> {
  await page.getByRole('button', { name: `Till ${till}` }).click();
  await page.getByRole('button', { name: `Slot ${slot}` }).click();
}

describe('HomeScreen modules by role (real browser)', () => {
  afterEach(() => {
    resetShiftStore();
    useAuthStore.getState().signOut();
    localStorage.clear();
  });

  it('shows every module an owner can view', async () => {
    signInAs('OWNER');
    await renderHome();

    await expect
      .element(page.getByRole('button', { name: 'Fuel Pricing' }))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Cash Management' }))
      .toBeVisible();
  });

  it('hides modules a cashier cannot view', async () => {
    signInAs('CASHIER');
    seedOpenShift();
    await renderHome();

    await expect
      .element(page.getByRole('button', { name: 'Daily Shift' }))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Fuel Pricing' }))
      .not.toBeInTheDocument();
  });
});

describe('HomeScreen shift (real browser)', () => {
  afterEach(() => {
    uninstallFakeDevice();
    resetShiftStore();
    useAuthStore.getState().signOut();
    localStorage.clear();
  });

  it('starts a shift from the welcome header', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({ current: { status: 'none' } });
    installFakeDevice();
    await renderHome();

    await pickTillAndSlot(2, 3);
    await page.getByRole('button', { name: 'Start shift' }).click();

    await expect.element(page.getByText(/Shift started at/)).toBeVisible();
    await expect.element(page.getByText(/Till 2, slot 3/)).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Start shift' }))
      .not.toBeInTheDocument();
    // The shift starts on this device; the server is told later.
    expect(window.api.shifts.start).toHaveBeenCalledWith(
      4,
      { tillNumber: 2, slotNumber: 3 },
      { userName: 'u1', role: 'CASHIER' },
    );
  });

  it('shows why a shift could not be started and keeps the button', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({ current: { status: 'none' } });
    installFakeDevice().failNextStart('Database down');
    await renderHome();

    await pickTillAndSlot(1, 1);
    await page.getByRole('button', { name: 'Start shift' }).click();

    await expect.element(page.getByText('Database down')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Start shift' }))
      .toBeEnabled();
  });

  it('keeps Daily Shift locked until a shift is started', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({ current: { status: 'none' } });
    await renderHome();

    // The card's name also carries its hint, hence the pattern.
    await expect
      .element(page.getByRole('button', { name: /^Daily Shift/ }))
      .toBeDisabled();
    await expect
      .element(page.getByText('Start your shift first.'))
      .toBeVisible();
  });

  it('asks before opening Daily Shift and opens it on Continue', async () => {
    signInAs('CASHIER');
    seedOpenShift();
    const onSelectModule = vi.fn();
    await renderHome(onSelectModule);

    await page.getByRole('button', { name: 'Daily Shift' }).click();
    await expect
      .element(page.getByRole('dialog', { name: 'Ready to close your shift?' }))
      .toBeVisible();
    expect(onSelectModule).not.toHaveBeenCalled();

    await page.getByRole('button', { name: 'Continue' }).click();
    expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
  });

  it('stays on the home screen when the confirmation is declined', async () => {
    signInAs('CASHIER');
    seedOpenShift();
    const onSelectModule = vi.fn();
    await renderHome(onSelectModule);

    await page.getByRole('button', { name: 'Daily Shift' }).click();
    await page.getByRole('button', { name: 'Not yet' }).click();

    expect(onSelectModule).not.toHaveBeenCalled();
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('needs a till and a slot before the shift can be started', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({ current: { status: 'none' } });
    installFakeDevice();
    await renderHome();

    const start = page.getByRole('button', { name: 'Start shift' });
    await expect.element(start).toBeDisabled();
    // A slot is chosen for a till, so none can be picked before one.
    await expect
      .element(page.getByRole('button', { name: 'Slot 1' }))
      .toBeDisabled();

    await page.getByRole('button', { name: 'Till 1' }).click();
    await expect.element(start).toBeDisabled();

    await page.getByRole('button', { name: 'Slot 2' }).click();
    await expect.element(start).toBeEnabled();
  });

  it('offers the cashier every till of the shop in 3 slots', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({ current: { status: 'none' } });
    installFakeDevice();
    await renderHome();

    await expect
      .element(page.getByRole('button', { name: 'Till 1' }))
      .toBeVisible();
    expect(
      page.getByRole('button', { name: /^Till \d+$/ }).elements(),
    ).toHaveLength(TILL_COUNT);
    expect(
      page.getByRole('button', { name: /^Slot \d+$/ }).elements(),
    ).toHaveLength(3);
  });

  it.each(['MANAGER', 'SUPERVISOR'])(
    'gives a %s no shift to start or close',
    async (role) => {
      signInAs(role);
      useShiftStore.setState({ current: { status: 'none' } });
      const onSelectModule = vi.fn();
      await renderHome(onSelectModule);

      await expect
        .element(page.getByRole('button', { name: 'Start shift' }))
        .not.toBeInTheDocument();
      await page.getByRole('button', { name: /^Daily Shift/ }).click();
      expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    },
  );

  it('has no shift controls or closing prompt for an owner', async () => {
    signInAs('OWNER');
    useShiftStore.setState({ current: { status: 'none' } });
    const onSelectModule = vi.fn();
    await renderHome(onSelectModule);

    await expect
      .element(page.getByRole('button', { name: 'Start shift' }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole('button', { name: /^Daily Shift/ }))
      .toBeEnabled();

    await page.getByRole('button', { name: /^Daily Shift/ }).click();
    expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });
});
