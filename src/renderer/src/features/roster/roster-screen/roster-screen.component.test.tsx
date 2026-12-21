import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { RosterScreen } from '@/features/roster/roster-screen';
import { installFakeDevice, uninstallFakeDevice } from '@/test/fake-device';

// One cashier, nobody assigned yet; a save answers with the given status.
function stubRoster(saveStatus = 200): ReturnType<typeof vi.fn> {
  const fetch = vi.fn((input: string, init?: RequestInit) => {
    if (init?.method === 'PUT')
      return Promise.resolve(
        Response.json({ message: 'Database down' }, { status: saveStatus }),
      );
    const data = String(input).includes('/cashiers')
      ? [{ id: 7, userName: 'cashier1' }]
      : [];
    return Promise.resolve(Response.json({ data }));
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const cell = (till: number, slot: number): ReturnType<typeof page.getByRole> =>
  page.getByRole('combobox', { name: `Till ${till}, slot ${slot}` });

describe('RosterScreen (real browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    uninstallFakeDevice();
  });

  it('puts a cashier on a till and slot', async () => {
    installFakeDevice();
    const fetch = stubRoster();
    await render(<RosterScreen onExit={() => {}} />);

    await cell(2, 3).selectOptions('7');

    await expect.element(cell(2, 3)).toHaveValue('7');
    const save = fetch.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === 'PUT',
    );
    expect(JSON.parse(String((save?.[1] as RequestInit).body))).toMatchObject({
      slotNumber: 3,
      tillNumber: 2,
      userId: 7,
    });
  });

  it('leaves the till and slot unchanged when it cannot be saved', async () => {
    installFakeDevice();
    stubRoster(409);
    await render(<RosterScreen onExit={() => {}} />);

    await cell(1, 1).selectOptions('7');

    await expect.element(page.getByText('Database down')).toBeVisible();
    await expect.element(cell(1, 1)).toHaveValue('');
  });

  it('says which till this computer is, with no way to change it', async () => {
    installFakeDevice(null, 2);
    stubRoster();
    await render(<RosterScreen onExit={() => {}} />);

    await expect
      .element(page.getByText(/This computer is Till 2/))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: /till/i }))
      .not.toBeInTheDocument();
  });

  it('says when this computer is not a till', async () => {
    installFakeDevice(null, null, 'office');
    stubRoster();
    await render(<RosterScreen onExit={() => {}} />);

    await expect.element(page.getByText('not a till')).toBeVisible();
  });
});
