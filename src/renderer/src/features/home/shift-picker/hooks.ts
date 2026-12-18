import { useState } from 'react';
import { SLOT_COUNT } from '@/features/shift/constants';
import { tillKey } from '@/features/shift/hooks';
import type { TakenTills } from '@/features/shift/types';
import type { UseShiftPicker } from './types';

export function useShiftPicker(taken: TakenTills): UseShiftPicker {
  const [tillNumber, setTill] = useState<number | null>(null);
  const [slotNumber, setSlot] = useState<number | null>(null);

  const isSlotTaken = (slot: number): boolean =>
    tillNumber !== null && taken.has(tillKey(tillNumber, slot));
  const isTillFull = (till: number): boolean =>
    Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).every((slot) =>
      taken.has(tillKey(till, slot)),
    );

  // Picking a till clears a slot that the new till has already used.
  const setTillNumber = (till: number): void => {
    setTill(till);
    if (slotNumber !== null && taken.has(tillKey(till, slotNumber)))
      setSlot(null);
  };

  const choice =
    tillNumber === null || slotNumber === null || isSlotTaken(slotNumber)
      ? null
      : { tillNumber, slotNumber };

  return {
    tillNumber,
    slotNumber,
    setTillNumber,
    setSlotNumber: setSlot,
    choice,
    isTillFull,
    isSlotTaken,
  };
}
