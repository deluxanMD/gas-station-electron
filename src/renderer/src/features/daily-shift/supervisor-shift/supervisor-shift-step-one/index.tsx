import type { JSX } from 'react';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { useShiftReview } from './hooks';
import { ShiftReview } from './shift-review';
import type { ReviewShiftsProps } from './types';

export function ReviewShifts({
  formId,
  onNext,
}: ReviewShiftsProps): JSX.Element {
  const store = useSupervisorShiftStore();
  const state = useShiftReview({
    onNext,
    reviewedIds: store.selectedShiftIds,
    stored: store.consolidated,
    onReviewed: store.setReviewedShifts,
    save: (ids, result) => {
      store.setSelectedShiftIds(ids);
      store.setConsolidated(result);
    },
  });

  return (
    <ShiftReview
      formId={formId}
      title="Assign a till to each shift"
      state={state}
    />
  );
}
