import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { SiteScreen } from '.';

vi.mock('@/features/dispatch/api', () => ({
  fetchSites: () =>
    Promise.resolve([
      {
        id: 1,
        name: 'King St',
        address: '1 King St',
        active: true,
        tanks: [
          {
            tankNumber: 1,
            product: 'REGULAR',
            capacityLitres: 50_000,
            safeFillLitres: 45_000,
            bufferLitres: 5000,
          },
        ],
      },
    ]),
  saveRecord: vi.fn(),
}));

describe('SiteScreen (real browser)', () => {
  it('shows only the name until the site is opened', async () => {
    void render(<SiteScreen onExit={vi.fn()} />);

    const card = page.getByRole('button', { name: 'King St' });
    await expect.element(card).toBeVisible();
    await expect.element(page.getByText('1 King St')).not.toBeInTheDocument();

    await card.click();

    const details = page.getByRole('dialog', { name: 'King St' });
    await expect.element(details.getByText('1 King St')).toBeVisible();
    await expect.element(details.getByText('Regular (87)')).toBeVisible();

    await details.getByRole('button', { name: 'Edit' }).click();

    await expect
      .element(page.getByRole('form', { name: 'Edit King St' }))
      .toBeVisible();
  });
});
