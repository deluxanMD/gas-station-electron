import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { draftStorage } from '@/lib/draft-storage';
import type { SupervisorShiftState } from './types';

export const SUPERVISOR_DRAFT_NAME = 'draft-supervisor-shift';

// The entered figures are kept as a draft for the shift (see drafts.ts). The reviewed cashier shifts are not: they
// come from the server and are read again.
export const useSupervisorShiftStore = create<SupervisorShiftState>()(
  persist(
    (set) => ({
      drafts: { fuelDelivery: null, fuelDips: null },
      setDraft: (key, values) =>
        set((s) => ({ drafts: { ...s.drafts, [key]: values } })),
      showErrors: false,
      setShowErrors: (showErrors) => set({ showErrors }),
      reviewedShifts: [],
      setReviewedShifts: (reviewedShifts) => set({ reviewedShifts }),
      selectedShiftIds: [],
      setSelectedShiftIds: (selectedShiftIds) => set({ selectedShiftIds }),
      consolidated: null,
      setConsolidated: (consolidated) => set({ consolidated }),
      fuelDelivery: null,
      setFuelDelivery: (fuelDelivery) => set({ fuelDelivery }),
      fuelDips: null,
      setFuelDips: (fuelDips) => set({ fuelDips }),
    }),
    {
      name: SUPERVISOR_DRAFT_NAME,
      storage: createJSONStorage(() => draftStorage),
      skipHydration: true,
      partialize: ({ drafts, fuelDelivery, fuelDips }) => ({
        drafts,
        fuelDelivery,
        fuelDips,
      }),
    },
  ),
);
