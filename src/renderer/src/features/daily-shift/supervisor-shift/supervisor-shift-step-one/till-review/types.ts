import type { ConsolidatedShifts, ReviewShift } from '@/features/shift/types';

export interface TillReviewProps {
  // Today's cashier shifts; those the review covers are picked by `consolidated.shiftIds`.
  shifts: ReviewShift[];
  // The values accumulated over every reviewed till.
  consolidated: ConsolidatedShifts;
}

export type TillValues =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; byTill: Map<string, ConsolidatedShifts> };

// A till's shifts across the day's slots, shown as one column.
export interface TillGroup {
  // The till number, or the shift's own key for a shift made before tills existed.
  key: string;
  tillNumber: number | null;
  userNames: string[];
  shifts: ReviewShift[];
}
