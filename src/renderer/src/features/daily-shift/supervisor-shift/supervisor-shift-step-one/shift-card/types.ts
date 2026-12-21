import type { Approvals, ShiftSlot } from '../types';

export interface ShiftCardProps {
  slot: ShiftSlot;
  approvals: Approvals;
  selected: boolean;
  onSelect: (slot: ShiftSlot) => void;
}
