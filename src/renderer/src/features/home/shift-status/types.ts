import type { CurrentShift } from '@/features/shift/types';

export interface ShiftStatusProps {
  current: CurrentShift;
  // Looks for the shift again, starting the assigned one if it now can.
  onRetry: () => void;
}
