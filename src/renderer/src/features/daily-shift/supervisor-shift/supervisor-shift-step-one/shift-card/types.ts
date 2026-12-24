import type { ReviewShift } from '@/features/shift/types';
import type { Approvals, SubmittedShift, Tills } from '../types';

export interface ShiftCardProps {
  card: SubmittedShift;
  tills: Tills;
  approvals: Approvals;
  assigning: boolean;
  onAssign: (shift: ReviewShift, tillNumber: number | null) => void;
}

export type TillAssignmentProps = Pick<
  ShiftCardProps,
  'card' | 'tills' | 'assigning' | 'onAssign'
>;
