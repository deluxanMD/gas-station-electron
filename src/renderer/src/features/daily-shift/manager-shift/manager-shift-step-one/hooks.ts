import { useShiftReview } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/hooks';
import type { UseShiftReviewReturn } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/types';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';

export function useReviewCashierReports(
  onNext: () => void,
): UseShiftReviewReturn {
  const store = useManagerShiftStore();
  return useShiftReview({
    onNext,
    selectedSlot: store.selectedSlot,
    reviewedIds: store.selectedShiftIds,
    stored: store.consolidated,
    onSelect: (slot, ids) => {
      store.setSelectedSlot(slot);
      store.setSelectedShiftIds(ids);
      store.setConsolidated(null);
    },
    save: (ids, result) => {
      store.setSelectedShiftIds(ids);
      store.setConsolidated(result);
    },
  });
}
