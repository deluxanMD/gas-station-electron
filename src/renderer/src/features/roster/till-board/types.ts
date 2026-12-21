import type { Cashier, ShiftAssignment } from '@/features/roster/types';
import type { ShiftWithUser } from '@/features/shift/types';

export interface TillBoardProps {
  // The business date shown, YYYY-MM-DD.
  date: string;
  cashiers: Cashier[];
  assignments: ShiftAssignment[];
  // True while a change is being saved; the choices wait.
  saving: boolean;
  onAssign: (
    slotNumber: number,
    tillNumber: number,
    userId: number | null,
  ) => void;
}

export type TillBoardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; shifts: ShiftWithUser[] };

export interface UseTillBoard {
  state: TillBoardState;
  refresh: () => void;
}
