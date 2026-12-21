import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { ModuleId } from '@/features/auth/types';
import { useAuthStore } from '@/features/auth/auth-store';
import { START_BLOCKED } from '@/features/shift/constants';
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

  it('says why no shift was started and offers to check again', async () => {
    signInAs('CASHIER');
    useShiftStore.setState({
      current: { status: 'none', reason: START_BLOCKED.noSlot },
    });
    installFakeDevice();
    await renderHome();

    await expect.element(page.getByText(START_BLOCKED.noSlot)).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Check again' }))
      .toBeEnabled();
    // The cashier never chooses a till or a slot.
    await expect
      .element(page.getByRole('button', { name: /^(Till|Slot) \d+$/ }))
      .not.toBeInTheDocument();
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
      .element(page.getByText('Your shift has not started.'))
      .toBeVisible();
  });

  it('opens Daily Shift directly once a shift is open', async () => {
    signInAs('CASHIER');
    seedOpenShift();
    const onSelectModule = vi.fn();
    await renderHome(onSelectModule);

    await page.getByRole('button', { name: 'Daily Shift' }).click();
    expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
  });

  it.each(['MANAGER', 'SUPERVISOR'])(
    'gives a %s no shift to start or close',
    async (role) => {
      signInAs(role);
      useShiftStore.setState({ current: { status: 'none' } });
      const onSelectModule = vi.fn();
      await renderHome(onSelectModule);

      await expect
        .element(page.getByRole('button', { name: 'Check again' }))
        .not.toBeInTheDocument();
      await page.getByRole('button', { name: /^Daily Shift/ }).click();
      expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
    },
  );

  it('has no shift controls for an owner', async () => {
    signInAs('OWNER');
    useShiftStore.setState({ current: { status: 'none' } });
    const onSelectModule = vi.fn();
    await renderHome(onSelectModule);

    await expect
      .element(page.getByRole('button', { name: 'Check again' }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole('button', { name: /^Daily Shift/ }))
      .toBeEnabled();

    await page.getByRole('button', { name: /^Daily Shift/ }).click();
    expect(onSelectModule).toHaveBeenCalledWith('daily-shift');
  });
});
