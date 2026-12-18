import type { CurrentShift, TakenTills } from '@/features/shift/types';
import type { ShiftTill } from '@/lib/ipc';

export interface ShiftStatusProps {
  current: CurrentShift;
  onStart: (till: ShiftTill) => void;
  starting: boolean;
  // Why the last start attempt failed, if it did.
  startError: string | null;
  // The tills and slots that already have a shift today.
  taken: TakenTills;
  onRetry: () => void;
}
