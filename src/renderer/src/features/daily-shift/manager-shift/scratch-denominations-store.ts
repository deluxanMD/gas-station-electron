import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { SCRATCH_DENOMINATIONS } from './manager-shift-step-three/constants';
import type { ScratchDenominationsState } from './types';

export const SCRATCH_DENOMINATIONS_STORAGE_NAME =
  'config-scratch-denominations';

// Kept on the device for everyone (not per user or shift): it is the shop's setting, not a half-entered figure.
export const useScratchDenominationsStore = create<ScratchDenominationsState>()(
  persist(
    (set) => ({
      visible: [...SCRATCH_DENOMINATIONS],
      setVisible: (visible) =>
        set({
          visible: SCRATCH_DENOMINATIONS.filter((d) => visible.includes(d)),
        }),
    }),
    {
      name: SCRATCH_DENOMINATIONS_STORAGE_NAME,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

// For code outside React; a saved list that is empty or unreadable falls back to showing every bill.
export function getVisibleScratchDenominations(): readonly number[] {
  const { visible } = useScratchDenominationsStore.getState();
  return visible.length > 0 ? visible : SCRATCH_DENOMINATIONS;
}
