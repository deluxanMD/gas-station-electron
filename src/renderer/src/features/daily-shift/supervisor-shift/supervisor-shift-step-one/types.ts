import type { FormEvent } from 'react';
import type {
  ConsolidatedShifts,
  ReviewedShift,
  ReviewShift,
  ShiftApproval,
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
  // Reads the list again, keeping the one on screen until the new one arrives.
  reload: () => void;
}

export interface UseAssignTillsReturn {
  // Gives a submitted shift its till, or takes it off (`null`).
  assign: (shift: ReviewShift, tillNumber: number | null) => void;
  assigning: boolean;
  assignError: string | null;
}

// A submitted shift as the supervisor and manager see it, numbered in the order it was submitted.
export interface SubmittedShift {
  number: number;
  shift: ReviewShift;
}

// The shop's till numbers.
export type Tills =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; numbers: number[] };

// Which shifts are approved; `unavailable` when the status could not be read.
export type Approvals =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; byShiftId: Map<number, ShiftApproval> };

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
  reviewedIds: string[];
  stored: ConsolidatedShifts | null;
  // Keeps, for the later steps and the approval, the shifts that have a till.
  onReviewed: (shifts: ReviewedShift[]) => void;
  save: (ids: string[], consolidated: ConsolidatedShifts) => void;
}

export interface UseShiftReviewReturn
  extends UseTodayShiftsReturn, UseAssignTillsReturn {
  businessDate: string;
  cards: SubmittedShift[];
  tills: Tills;
  approvals: Approvals;
  review: AutoReview;
  error: string | null;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
}
