import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { DriversScreen } from '.';

const api = vi.hoisted(() => ({ saveRecord: vi.fn() }));

vi.mock('@/features/dispatch/api', () => ({
  ...api,
  fetchDrivers: () => Promise.resolve([]),
}));

describe('DriversScreen (real browser)', () => {
  it('adds a driver once a name is entered', async () => {
    void render(<DriversScreen onExit={vi.fn()} />);
    const form = page.getByRole('form', { name: 'Add driver' });

    await form.getByRole('button', { name: 'Add driver' }).click();
    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent('Enter the Name.');
    expect(api.saveRecord).not.toHaveBeenCalled();

    await form.getByLabelText('Name').fill('Sam Perera');
    await form.getByLabelText('Phone').fill('555-0100');
    await form.getByLabelText('Email').fill('sam@example.com');
    await form.getByRole('button', { name: 'Add driver' }).click();

    await expect
      .poll(() => api.saveRecord.mock.calls.at(-1))
      .toEqual([
        'drivers',
        null,
        {
          name: 'Sam Perera',
          phone: '555-0100',
          email: 'sam@example.com',
          active: true,
        },
      ]);
  });
});
