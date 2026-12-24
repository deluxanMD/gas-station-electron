import type { JSX } from 'react';
import { ShiftReview } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-one/shift-review';
import { useReviewCashierReports } from './hooks';
import type { ReviewCashierReportsProps } from './types';

export function ReviewCashierReports({
  formId,
  onNext,
}: ReviewCashierReportsProps): JSX.Element {
  const state = useReviewCashierReports(onNext);

  return (
    <ShiftReview
      formId={formId}
      title="Assign a till to each shift"
      state={state}
    />
  );
}
