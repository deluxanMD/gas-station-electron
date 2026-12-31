import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { FleetScreen } from '.';

const api = vi.hoisted(() => ({ saveRecord: vi.fn(), deleteRecord: vi.fn() }));

vi.mock('@/features/dispatch/api', () => ({
  ...api,
  fetchTrucks: () =>
    Promise.resolve([{ id: 3, unitNumber: 'T-12', plate: null, active: true }]),
  fetchTrailers: () => Promise.resolve([]),
}));

describe('FleetScreen (real browser)', () => {
  it('adds a trailer', async () => {
    void render(<FleetScreen onExit={vi.fn()} />);
    const form = page.getByRole('form', { name: 'Add trailer' });

    await form.getByLabelText('Unit number').fill('TR-1');
    const size = form.getByLabelText(/Compartment sizes/);
    const addSize = form.getByRole('button', { name: 'Add size' });
    await expect.element(addSize).toBeDisabled();
    await size.fill('12000');
    await form.getByRole('button', { name: 'Add size' }).click();
    await size.fill('5000');
    await form.getByRole('button', { name: 'Add size' }).click();
    await form.getByRole('button', { name: 'Remove 5,000 L' }).click();
    // Left in the box: saving still takes it.
    await size.fill('8000');
    await form.getByRole('button', { name: 'Add trailer' }).click();

    await expect
      .poll(() => api.saveRecord.mock.calls.at(-1))
      .toEqual([
        'trailers',
        null,
        {
          unitNumber: 'TR-1',
          compartmentLitres: [12_000, 8000],
          active: true,
        },
      ]);
  });

  it('deletes a truck only after a second click', async () => {
    api.deleteRecord.mockRejectedValueOnce(
      new Error('This truck is on a trip'),
    );
    void render(<FleetScreen onExit={vi.fn()} />);

    await page.getByRole('button', { name: 'Delete T-12' }).click();
    expect(api.deleteRecord).not.toHaveBeenCalled();
    await page.getByRole('button', { name: 'Confirm delete T-12' }).click();

    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent('This truck is on a trip');
    expect(api.deleteRecord).toHaveBeenCalledWith('trucks', 3);
  });
});
