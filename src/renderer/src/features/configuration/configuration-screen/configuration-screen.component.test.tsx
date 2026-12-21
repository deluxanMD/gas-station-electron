import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { SCRATCH_DENOMINATIONS } from '@/features/daily-shift/manager-shift/manager-shift-step-three/constants';
import { useScratchDenominationsStore } from '@/features/daily-shift/manager-shift/scratch-denominations-store';
import { ConfigurationScreen } from './index';

describe('Configuration screen (real browser)', () => {
  afterEach(() => {
    useScratchDenominationsStore
      .getState()
      .setVisible([...SCRATCH_DENOMINATIONS]);
    localStorage.clear();
  });

  it('hides and shows a bill for the scratch ticket step', async () => {
    await render(<ConfigurationScreen onExit={() => {}} />);

    await page.getByRole('checkbox', { name: '$1' }).click();
    expect(useScratchDenominationsStore.getState().visible).not.toContain(1);

    await page.getByRole('checkbox', { name: '$1' }).click();
    expect(useScratchDenominationsStore.getState().visible).toContain(1);
  });

  it('keeps at least one bill visible', async () => {
    useScratchDenominationsStore.getState().setVisible([5]);
    await render(<ConfigurationScreen onExit={() => {}} />);

    await page.getByRole('checkbox', { name: '$5' }).click();
    await expect.element(page.getByRole('alert')).toBeVisible();
    expect(useScratchDenominationsStore.getState().visible).toEqual([5]);
  });
});
