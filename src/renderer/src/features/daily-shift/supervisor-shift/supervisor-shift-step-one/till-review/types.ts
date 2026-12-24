import type { ConsolidatedShifts, ReviewShift } from '@/features/shift/types';

export interface TillReviewProps {
  // The day's submitted shifts, assigned or not.
  shifts: ReviewShift[];
  // The tills that always have a column.
  tillNumbers: number[];
  // The values summed over all of those shifts; null when there are none.
  consolidated: ConsolidatedShifts | null;
}

export type TillValues =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; byTill: Map<string, ConsolidatedShifts> };

// A till's shifts across the day, shown as one column.
export interface TillGroup {
  // The till number, or the shift's own key for a shift made before tills existed.
  key: string;
  tillNumber: number | null;
  shifts: ReviewShift[];
}
