import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useAuthStore } from '@/features/auth/auth-store';
import { resetShiftStore, seedOpenShift } from '@/features/shift/test-utils';
import { stubShiftApi } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/test-utils';
import { DailyShiftScreen } from '@/features/daily-shift/daily-shift-screen';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { DIP_PRODUCTS } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-three/constants';

function encodePart(value: object): string {
  return btoa(JSON.stringify(value));
}

const NONE = { regular: 0, premium: 0, diesel: 0 };

// The shift day is 2026-11-09 (see the shifts the stub returns); the day before ended with these dips.
const VARIANCE_DAYS = [
  {
    businessDate: '2026-11-08',
    missingFuel: [],
    dispensed: { reg87: 0, extra89: 0, supr91: 0, plus93: 0, diesel: 0 },
    delivered: NONE,
    dip: { regular: 1000, premium: 500, diesel: 800 },
  },
  {
    businessDate: '2026-11-09',
    missingFuel: [
      { slotNumber: 3, tillNumber: 2, cashier: 'cashier2', open: true },
    ],
    dispensed: { reg87: 100, extra89: 30, supr91: 60, plus93: 10, diesel: 20 },
    delivered: NONE,
    dip: { regular: 850, premium: 480, diesel: 770 },
  },
];

async function openReport(fuelVariance?: Response): Promise<void> {
  const token = `${encodePart({ alg: 'HS256' })}.${encodePart({ sub: 'u2', role: 'SUPERVISOR' })}.sig`;
  useAuthStore.getState().signIn(token, 7);
  stubShiftApi({ fuelVariance });
  seedOpenShift();
  await render(<DailyShiftScreen onExit={() => {}} />);
  await expect
    .element(page.getByRole('button', { name: 'View Shift 1' }))
    .toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
}

describe('Greenbook Variance Report in the supervisor flow (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShiftStore();
    useAuthStore.getState().signOut();
    useSupervisorShiftStore.setState({
      reviewedShifts: [],
      selectedShiftIds: [],
      drafts: { fuelDelivery: null, fuelDips: null },
      showErrors: false,
      fuelDelivery: null,
      fuelDips: null,
    });
    localStorage.clear();
  });

  it('shows the figures of the selected shift day from the server', async () => {
    await openReport(Response.json({ data: VARIANCE_DAYS }));
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();

    const cell = (
      product: string,
      column: string,
    ): ReturnType<typeof page.getByTestId> =>
      page.getByTestId(`dip-2026-11-09-${product}-${column}`);
    // Opening 1000 less 100 + 30 x 2/3 + 60 x 1/3 drawn from the 87 tank.
    await expect
      .element(cell('reg-e-87', 'opening'))
      .toHaveTextContent('1,000.000');
    await expect
      .element(cell('reg-e-87', 'theoretical'))
      .toHaveTextContent('860.000');
    await expect
      .element(cell('reg-e-87', 'actual'))
      .toHaveTextContent('850.000');
    await expect
      .element(cell('reg-e-87', 'variance'))
      .toHaveTextContent('-10.000');
    await expect
      .element(cell('reg-e-87', 'variancePct'))
      .toHaveTextContent('-10.00%');
    await expect
      .element(cell('extr-e-89', 'dispensed'))
      .toHaveTextContent('30.000');
  });

  it('flags the shifts of a day that have not submitted fuel, and only that day', async () => {
    await openReport(Response.json({ data: VARIANCE_DAYS }));
    await page.getByRole('button', { name: 'Next' }).click();
    const flag = page.getByTestId('dip-2026-11-09-missing-fuel');
    await expect.element(flag).toBeVisible();
    const text = flag.element().textContent;
    expect(text).toContain('1 shift has not submitted fuel');
    expect(text).toContain('Till 2 (cashier2, still open)');
    expect(
      page.getByTestId('dip-2026-11-08-missing-fuel').elements(),
    ).toHaveLength(0);
  });

  it('counts the dips typed in the earlier step before they are saved', async () => {
    await openReport(
      Response.json({ data: [{ ...VARIANCE_DAYS[1], dip: null }] }),
    );
    await page.getByLabelText('Date').fill('2026-11-09');
    await page.getByLabelText('Time').fill('22:15');
    for (const product of DIP_PRODUCTS) {
      await page.getByLabelText(`${product} TC volume`).fill('900');
      await page.getByLabelText(`${product} 90% ullage`).fill('100');
    }
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.element(page.getByText('Step 4 of 4')).toBeVisible();

    await expect
      .element(page.getByTestId('dip-2026-11-09-reg-e-87-actual'))
      .toHaveTextContent('900.000');
  });

  it('says so and can retry when the figures cannot be loaded', async () => {
    await openReport(
      Response.json({ message: 'Database down' }, { status: 500 }),
    );
    await page.getByRole('button', { name: 'Next' }).click();

    await expect.element(page.getByText('Database down')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Retry' }))
      .toBeVisible();
  });
});
