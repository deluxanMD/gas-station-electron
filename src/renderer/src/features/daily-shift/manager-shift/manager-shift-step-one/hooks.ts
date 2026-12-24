import { useShiftReview } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/hooks';
import type { UseShiftReviewReturn } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/types';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';

export function useReviewCashierReports(
  onNext: () => void,
): UseShiftReviewReturn {
  const store = useManagerShiftStore();
  return useShiftReview({
    onNext,
    reviewedIds: store.selectedShiftIds,
    stored: store.consolidated,
    onReviewed: store.setReviewedShifts,
    save: (ids, result) => {
      store.setSelectedShiftIds(ids);
      store.setConsolidated(result);
    },
  });
}
