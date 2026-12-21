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

  return (
    <ShiftReview
      formId={formId}
      title="Select the shift to review"
      state={state}
    />
  );
}
