import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { resetShiftStore } from '@/features/shift/test-utils';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { stubManagerShiftApi } from '@/features/daily-shift/manager-shift/test-utils';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

const NONE = { regular: 0, premium: 0, diesel: 0 };

describe('Greenbook Variance Report in the manager flow (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useManagerShiftStore.getState().reset();
    localStorage.clear();
  });

  it('shows the figures of the selected shift day, newest day first', async () => {
    const fetchMock = stubManagerShiftApi({
      fuelVariance: Response.json({
        data: [
          {
            businessDate: '2026-11-08',
            dispensed: {
              reg87: 0,
              extra89: 0,
              supr91: 0,
              plus93: 0,
              diesel: 0,
            },
            delivered: NONE,
            dip: { regular: 1000, premium: 500, diesel: 800 },
          },
          {
            businessDate: '2026-11-09',
            dispensed: {
              reg87: 100,
              extra89: 0,
              supr91: 0,
              plus93: 10,
              diesel: 20,
            },
            delivered: { regular: 50, premium: 0, diesel: 0 },
            dip: { regular: 950, premium: 490, diesel: 780 },
          },
        ],
      }),
    });
    const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u3', role: 'MANAGER' })}.sig`;
    useAuthStore.getState().signIn(token, 3);
    await render(<DailyShiftScreen onExit={() => {}} />);
    await expect
      .element(page.getByRole('button', { name: 'View Shift 1' }))
      .toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 2 of 5')).toBeVisible();

    // 1000 opening + 50 delivered - 100 sold = 950, and 950 was dipped.
    await expect
      .element(page.getByTestId('dip-2026-11-09-reg-e-87-theoretical'))
      .toHaveTextContent('950.000');
    await expect
      .element(page.getByTestId('dip-2026-11-09-reg-e-87-variance'))
      .toHaveTextContent('0.000');
    const url = String(
      fetchMock.mock.calls.find(([u]) =>
        String(u).includes('/fuel-variance'),
      )?.[0],
    );
    // The shift day and three days back (the extra one gives the oldest day its opening stock).
    expect(url).toContain('from=2026-11-06&to=2026-11-09');

    const headings = page.getByRole('heading', { level: 2 }).elements();
    expect(headings).toHaveLength(3);
  });
});
