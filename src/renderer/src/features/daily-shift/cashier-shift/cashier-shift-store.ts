import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { draftStorage } from '@/lib/draft-storage';
import type { CashierShiftState, StepDrafts } from './types';

export const EMPTY_DRAFTS: StepDrafts = {
  creditTotals: null,
  fuel: null,
  dailySummary: null,
  cashClose: null,
};

export const CASHIER_DRAFT_NAME = 'draft-cashier-shift';

// The entered figures are kept as a draft for the shift (see drafts.ts), so a restart in the middle does not lose them.
export const useCashierShiftStore = create<CashierShiftState>()(
  persist(
    (set) => ({
      drafts: EMPTY_DRAFTS,
      setDraft: (key, values) =>
        set((s) => ({ drafts: { ...s.drafts, [key]: values } })),
      showErrors: false,
      setShowErrors: (showErrors) => set({ showErrors }),
      creditTotals: null,
      setCreditTotals: (creditTotals) => set({ creditTotals }),
      fuel: null,
      setFuel: (fuel) => set({ fuel }),
      dailySummary: null,
      setDailySummary: (dailySummary) => set({ dailySummary }),
      cashClose: null,
      setCashClose: (cashClose) => set({ cashClose }),
      saving: false,
      setSaving: (saving) => set({ saving }),
      resetShift: () =>
        set({
          drafts: EMPTY_DRAFTS,
          showErrors: false,
          creditTotals: null,
          fuel: null,
          dailySummary: null,
          cashClose: null,
          saving: false,
        }),
    }),
    {
      name: CASHIER_DRAFT_NAME,
      storage: createJSONStorage(() => draftStorage),
      skipHydration: true,
      partialize: ({
        drafts,
        creditTotals,
        fuel,
        dailySummary,
        cashClose,
      }) => ({
        drafts,
        creditTotals,
        fuel,
        dailySummary,
        cashClose,
      }),
    },
  ),
);
