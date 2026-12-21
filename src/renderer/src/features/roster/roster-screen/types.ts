import type { Cashier, ShiftAssignment } from '@/features/roster/types';

export interface RosterScreenProps {
  onExit: () => void;
}

export type RosterState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      // The day these belong to.
      date: string;
      cashiers: Cashier[];
      assignments: ShiftAssignment[];
    };

export interface UseRoster {
  date: string;
  setDate: (date: string) => void;
  state: RosterState;
  // Puts a cashier on a till and slot, or (with null) leaves it with nobody.
  assign: (
    slotNumber: number,
    tillNumber: number,
    userId: number | null,
  ) => void;
  saving: boolean;
  saveError: string | null;
  retry: () => void;
}
