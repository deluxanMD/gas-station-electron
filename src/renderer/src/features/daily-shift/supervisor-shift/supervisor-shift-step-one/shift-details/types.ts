import type { SubmittedShift } from '../types';

export interface ShiftDetailsProps {
  card: SubmittedShift;
  // Who approved the shift and when, once it is.
  approvalDetail: string | null;
}
