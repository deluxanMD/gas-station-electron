import type { TakenTills } from '@/features/shift/types';
import type { ShiftTill } from '@/lib/ipc';

export interface ShiftPickerProps {
  // The tills and slots that already have a shift today; they cannot be chosen.
  taken: TakenTills;
  starting: boolean;
  onStart: (till: ShiftTill) => void;
}

export interface UseShiftPicker {
  tillNumber: number | null;
  slotNumber: number | null;
  setTillNumber: (tillNumber: number) => void;
  setSlotNumber: (slotNumber: number) => void;
  // The chosen till and slot, once both are chosen.
  choice: ShiftTill | null;
  // A till is unavailable when every slot of it is taken; a slot when the chosen till is taken in it.
  isTillFull: (tillNumber: number) => boolean;
  isSlotTaken: (slotNumber: number) => boolean;
}
