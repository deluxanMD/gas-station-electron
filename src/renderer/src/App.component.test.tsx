import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import App from '@/App';
import { AUTH_STORAGE_KEY, useAuthStore } from '@/features/auth/auth-store';
import { START_BLOCKED, wrongTill } from '@/features/shift/constants';
import { localDateString } from '@/lib/date';
import { installFakeDevice, uninstallFakeDevice } from '@/test/fake-device';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

function makeToken(role = 'MANAGER'): string {
  return `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'station1', role })}.signature`;
}

// The shift as this device holds it.
const OPEN_SHIFT = {
  clientId: '3f2b8c1e-6d4a-4b7e-9a10-5c2d8e7f1a90',
  id: 9,
  userId: 4,
  startTime: '2026-11-09T14:00:00.000Z',
  endTime: null,
  tillNumber: 1,
  slotNumber: 1,
  businessDate: '2026-11-09',
};

// Answers login, the current-shift lookup and any other call by URL.
function stubApi(
  currentShift: typeof OPEN_SHIFT | null = null,
  role = 'MANAGER',
  // The cashier's assignments today, as [till, slot].
  assigned: [number, number][] = [],
  till: number | null = 1,
  // Whether the server lets a cashier with no roster take this till for the current slot.
  claimable = true,
): void {
  installFakeDevice(currentShift, till);
  let claimed: [number, number] | null = null;
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string, init?: RequestInit) => {
      const url = String(input);
      let data: object | null = {};
      if (url.includes('/shift-assignments/claim')) {
        if (!claimable)
          return Promise.resolve(
            Response.json({ message: 'taken' }, { status: 409 }),
          );
        const body = JSON.parse(String(init?.body)) as {
          tillNumber: number;
          slotNumber: number;
        };
        claimed = [body.tillNumber, body.slotNumber];
        data = null;
      } else if (url.includes('/auth/login'))
        data = { token: makeToken(role), refreshToken: 'r', id: 4 };
      else if (url.includes('/shifts/current')) data = null;
      else if (url.includes('/shift-assignments'))
        data = [...assigned, ...(claimed ? [claimed] : [])].map(
          ([tillNumber, slotNumber]) => ({
            businessDate: localDateString(new Date()),
            tillNumber,
            slotNumber,
            userId: 4,
            userName: 'station1',
          }),
        );
      else if (url.includes('/shifts?')) data = [];
      return Promise.resolve(Response.json({ data }));
    }),
  );
}

function saveSession(role = 'MANAGER'): void {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      state: { token: makeToken(role), dbUserId: 4 },
      version: 0,
    }),
  );
}

async function submitCredentials(): Promise<void> {
  await page.getByLabelText('User ID').fill('station1');
  await page.getByLabelText('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign in' }).click();
}

describe('App navigation (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    uninstallFakeDevice();
    useAuthStore.getState().signOut();
    localStorage.clear();
    // Hash routing persists across tests in the same page.
    window.location.hash = '';
  });

  it('navigates to the home screen after login and back on sign out', async () => {
    stubApi();
    await render(<App />);
    await submitCredentials();

    await expect.element(page.getByText('Welcome, station1')).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect.element(page.getByLabelText('User ID')).toBeVisible();
  });

  it('signs in with no server when this device remembers the user', async () => {
    installFakeDevice();
    vi.mocked(window.api.credentials.loginOffline).mockResolvedValue({
      status: 'ok',
      dbUserId: 4,
      role: 'CASHIER',
      // Expired long ago: the sign-in must not depend on reading this token.
      token: `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'station1', role: 'CASHIER', exp: 1 })}.sig`,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('fetch failed'))),
    );
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText('Welcome, station1')).toBeVisible();
    expect(useAuthStore.getState().dbUserId).toBe(4);
    expect(window.api.credentials.loginOffline).toHaveBeenCalledWith({
      userId: 'station1',
      password: 'password123',
    });
  });

  it('says why when there is no server and the device does not know the user', async () => {
    installFakeDevice();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('fetch failed'))),
    );
    await render(<App />);

    await submitCredentials();

    await expect
      .element(page.getByText(/no recent sign-in for you/))
      .toBeVisible();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('remembers the password on this device after an online sign-in', async () => {
    stubApi();
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText('Welcome, station1')).toBeVisible();
    expect(window.api.credentials.remember).toHaveBeenCalledWith({
      userId: 'station1',
      dbUserId: 4,
      role: 'MANAGER',
      password: 'password123',
    });
  });

  it('opens the home screen on load when a token is saved', async () => {
    stubApi();
    saveSession();
    await useAuthStore.persist.rehydrate();

    await render(<App />);

    await expect.element(page.getByText('Welcome, station1')).toBeVisible();
  });

  it('opens daily shift from the home card after confirming, and returns home', async () => {
    stubApi(OPEN_SHIFT, 'CASHIER');
    saveSession('CASHIER');
    await useAuthStore.persist.rehydrate();

    await render(<App />);
    await page.getByRole('button', { name: 'Daily Shift' }).click();
    await expect.element(page.getByText('Step 1 of 4')).toBeVisible();

    await page.getByRole('button', { name: 'Back to home' }).click();
    await expect.element(page.getByText('Welcome, station1')).toBeVisible();
  });

  it('starts the assigned shift on this till as soon as a cashier signs in', async () => {
    stubApi(null, 'CASHIER', [[1, 2]]);
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(/Till 1, slot 2/)).toBeVisible();
    expect(window.api.shifts.start).toHaveBeenCalledWith(
      4,
      { tillNumber: 1, slotNumber: 2 },
      { userName: 'station1', role: 'CASHIER' },
    );
  });

  it('keeps a cashier off a till that is not the one they were given', async () => {
    stubApi(null, 'CASHIER', [[3, 2]]);
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(wrongTill(3, 1))).toBeVisible();
    expect(window.api.shifts.start).not.toHaveBeenCalled();
  });

  it('puts a cashier with no slot today on this till and starts their shift', async () => {
    stubApi(null, 'CASHIER');
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(/Till 1, slot/)).toBeVisible();
    expect(window.api.shifts.start).toHaveBeenCalledWith(
      4,
      expect.objectContaining({ tillNumber: 1 }),
      { userName: 'station1', role: 'CASHIER' },
    );
  });

  it('starts nothing when the till is already taken for the slot', async () => {
    stubApi(null, 'CASHIER', [], 1, false);
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(START_BLOCKED.taken)).toBeVisible();
    expect(window.api.shifts.start).not.toHaveBeenCalled();
  });

  it('starts nothing for a cashier on a computer that is not a till', async () => {
    installFakeDevice(null, null, 'office');
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) =>
        Promise.resolve(
          Response.json({
            data: String(input).includes('/auth/login')
              ? { token: makeToken('CASHIER'), refreshToken: 'r', id: 4 }
              : null,
          }),
        ),
      ),
    );
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(START_BLOCKED.notATill)).toBeVisible();
    expect(window.api.shifts.start).not.toHaveBeenCalled();
  });

  it('starts nothing until this computer has a till number', async () => {
    stubApi(null, 'CASHIER', [[1, 2]], null);
    await render(<App />);

    await submitCredentials();

    await expect.element(page.getByText(START_BLOCKED.noTill)).toBeVisible();
    expect(window.api.shifts.start).not.toHaveBeenCalled();
  });

  it('sends a user without an open shift away from the daily shift page', async () => {
    stubApi(null, 'CASHIER', [], 1, false);
    saveSession('CASHIER');
    await useAuthStore.persist.rehydrate();
    window.location.hash = '#/daily-shift';

    await render(<App />);

    await expect.element(page.getByText('Welcome, station1')).toBeVisible();
  });

  it('opens the login screen on load when no token is saved', async () => {
    await useAuthStore.persist.rehydrate();

    await render(<App />);

    await expect.element(page.getByLabelText('User ID')).toBeVisible();
  });
});
