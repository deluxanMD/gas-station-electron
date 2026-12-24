import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { draftStorage } from '@/lib/draft-storage';
import type { ManagerShiftState } from './types';

export const MANAGER_DRAFT_NAME = 'draft-manager-shift';

// The entered figures are kept as a draft for the shift (see drafts.ts). The reviewed cashier shifts are not: they
// come from the server and are read again.
const INITIAL_STATE = {
  drafts: {
    scratchTickets: null,
    lottoReports: null,
    lottoReconciliation: null,
  },
  showErrors: false,
  lottoPreviousDay: null,
  reviewedShifts: [],
  selectedShiftIds: [],
  consolidated: null,
  scratchTickets: null,
  lottoReports: null,
  lottoReconciliation: null,
};

export const useManagerShiftStore = create<ManagerShiftState>()(
  persist(
    (set) => ({
      reset: () => set(INITIAL_STATE),
      drafts: INITIAL_STATE.drafts,
      setDraft: (key, values) =>
        set((s) => ({ drafts: { ...s.drafts, [key]: values } })),
      showErrors: false,
      setShowErrors: (showErrors) => set({ showErrors }),
      lottoPreviousDay: null,
      setLottoPreviousDay: (lottoPreviousDay) => set({ lottoPreviousDay }),
      reviewedShifts: [],
      setReviewedShifts: (reviewedShifts) => set({ reviewedShifts }),
      selectedShiftIds: [],
      setSelectedShiftIds: (selectedShiftIds) => set({ selectedShiftIds }),
      consolidated: null,
      setConsolidated: (consolidated) => set({ consolidated }),
      scratchTickets: null,
      setScratchTickets: (scratchTickets) => set({ scratchTickets }),
      lottoReports: null,
      setLottoReports: (lottoReports) => set({ lottoReports }),
      lottoReconciliation: null,
      setLottoReconciliation: (lottoReconciliation) =>
        set({ lottoReconciliation }),
    }),
    {
      name: MANAGER_DRAFT_NAME,
      storage: createJSONStorage(() => draftStorage),
      skipHydration: true,
      // Version 1 changed what the Lotto Reports step keeps; an older copy of it cannot be read.
      version: 1,
      migrate: (saved) => {
        const state = saved as ManagerShiftState;
        return {
          ...state,
          drafts: { ...state.drafts, lottoReports: null },
          lottoPreviousDay: null,
          lottoReports: null,
        };
      },
      partialize: ({
        drafts,
        lottoPreviousDay,
        scratchTickets,
        lottoReports,
        lottoReconciliation,
      }) => ({
        drafts,
        lottoPreviousDay,
        scratchTickets,
        lottoReports,
        lottoReconciliation,
      }),
    },
  ),
);
