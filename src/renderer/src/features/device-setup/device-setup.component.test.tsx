import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { HomeScreen } from '@/features/home/home-screen';
import { installFakeDevice, uninstallFakeDevice } from '@/test/fake-device';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

function signInAs(role: string): void {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u1', role })}.sig`;
  useAuthStore.getState().signIn(token, 4);
}

const renderHome = (): ReturnType<typeof render> =>
  render(
    <HomeScreen userId="u1" onSignOut={() => {}} onSelectModule={() => {}} />,
  );

const SET_UP = 'Set up this computer';
const modules = (): ReturnType<typeof page.getByRole> =>
  page.getByRole('button', { name: 'Daily Shift' });

describe('Device setup (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    uninstallFakeDevice();
    useAuthStore.getState().signOut();
    localStorage.clear();
  });

  it.each(['MANAGER', 'SUPERVISOR'])(
    'makes a %s say what a new computer is before anything else',
    async (role) => {
      signInAs(role);
      installFakeDevice(null, null);
      await renderHome();

      await expect.element(page.getByText(SET_UP)).toBeVisible();
      await expect.element(modules()).not.toBeInTheDocument();
    },
  );

  it('gives a till computer the number the server chooses, after a confirmation', async () => {
    signInAs('MANAGER');
    installFakeDevice(null, null);
    const fetch = vi.fn(() =>
      Promise.resolve(Response.json({ data: { tillNumber: 3 } })),
    );
    vi.stubGlobal('fetch', fetch);
    await renderHome();

    await page.getByRole('button', { name: 'This is a till computer' }).click();
    // Nothing is asked of the server until it is confirmed.
    expect(fetch).not.toHaveBeenCalled();
    await page
      .getByRole('button', { name: 'Confirm: set up as a till' })
      .click();

    await expect.element(modules()).toBeVisible();
    expect(window.api.device.setTill).toHaveBeenCalledWith(3);
  });

  it('marks an office computer as not a till, with no till number', async () => {
    signInAs('MANAGER');
    installFakeDevice(null, null);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await renderHome();

    await page
      .getByRole('button', { name: 'This is not a till computer' })
      .click();

    await expect.element(modules()).toBeVisible();
    expect(window.api.device.markNotATill).toHaveBeenCalled();
    // No till is asked for; the home screen may then ask about dip requests.
    expect(fetch).not.toHaveBeenCalledWith(
      expect.stringContaining('/tills'),
      expect.anything(),
    );
  });

  it('shows why a till could not be set up and stays on the setup', async () => {
    signInAs('MANAGER');
    installFakeDevice(null, null);
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          Response.json(
            { message: 'All 4 tills of the shop are already set up' },
            { status: 409 },
          ),
        ),
      ),
    );
    await renderHome();

    await page.getByRole('button', { name: 'This is a till computer' }).click();
    await page
      .getByRole('button', { name: 'Confirm: set up as a till' })
      .click();

    await expect.element(page.getByText(/already set up/)).toBeVisible();
    await expect.element(modules()).not.toBeInTheDocument();
  });

  it('does not ask a set-up computer, or anyone who cannot set one up', async () => {
    signInAs('MANAGER');
    installFakeDevice(null, null, 'office');
    await renderHome();
    await expect.element(modules()).toBeVisible();
    await expect.element(page.getByText(SET_UP)).not.toBeInTheDocument();
  });

  it('never asks a cashier', async () => {
    signInAs('CASHIER');
    installFakeDevice(null, null);
    await renderHome();

    await expect.element(page.getByText(SET_UP)).not.toBeInTheDocument();
  });
});
