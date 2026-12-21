import type { FormEvent } from 'react';
import type {
  ConsolidatedShifts,
  ReviewShift,
  ShiftApproval,
  SlotRef,
} from '@/features/shift/types';

export interface ReviewShiftsProps {
  formId: string;
  onNext: () => void;
}

// Today's cashier shifts: the server's, with those this device holds that it does not know yet.
export type TodayShifts =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; shifts: ReviewShift[] };

export interface UseTodayShiftsReturn {
  today: TodayShifts;
  retry: () => void;
}

// A shift of the day as the supervisor and manager see it: one slot, with the shift each of its tills worked.
export interface ShiftSlot extends SlotRef {
  key: string;
  shifts: ReviewShift[];
}

// Which slots are approved; `unavailable` when the status could not be read.
export type Approvals =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; byKey: Map<string, ShiftApproval> };

export interface UseAutoReviewOptions {
  shifts: ReviewShift[];
  // The shift keys the store's values were reviewed for.
  reviewedIds: string[];
  stored: ConsolidatedShifts | null;
  save: (ids: string[], consolidated: ConsolidatedShifts) => void;
}

// `idle` means there are no shifts to review.
export interface AutoReview {
  status: 'idle' | 'loading' | 'error' | 'ready';
  message: string;
  consolidated: ConsolidatedShifts | null;
  retry: () => void;
}

export interface UseShiftReviewOptions {
  onNext: () => void;
  // The shift picked earlier, kept for the whole flow.
  selectedSlot: SlotRef | null;
  reviewedIds: string[];
  stored: ConsolidatedShifts | null;
  // Remembers the pick; the values of an earlier pick are no longer wanted.
  onSelect: (slot: SlotRef, shiftIds: string[]) => void;
  save: (ids: string[], consolidated: ConsolidatedShifts) => void;
}

export interface UseShiftReviewReturn extends UseTodayShiftsReturn {
  slots: ShiftSlot[];
  approvals: Approvals;
  selected: ShiftSlot | null;
  select: (slot: ShiftSlot) => void;
  review: AutoReview;
  error: string | null;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
}
