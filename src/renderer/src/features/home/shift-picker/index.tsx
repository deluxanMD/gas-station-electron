import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { SLOT_COUNT, TILL_COUNT } from '@/features/shift/constants';
import { useShiftPicker } from './hooks';
import type { ShiftPickerProps } from './types';

const numbers = (count: number): number[] =>
  Array.from({ length: count }, (_, i) => i + 1);

export function ShiftPicker({
  taken,
  starting,
  onStart,
}: ShiftPickerProps): JSX.Element {
  const picker = useShiftPicker(taken);

  return (
    <div className="flex items-center gap-4">
      <div role="group" aria-label="Till" className="flex items-center gap-1">
        {numbers(TILL_COUNT).map((till) => (
          <Button
            key={till}
            size="sm"
            variant={picker.tillNumber === till ? 'secondary' : 'outline'}
            aria-pressed={picker.tillNumber === till}
            disabled={picker.isTillFull(till)}
            onClick={() => picker.setTillNumber(till)}
          >
            Till {till}
          </Button>
        ))}
      </div>
      <div role="group" aria-label="Slot" className="flex items-center gap-1">
        {numbers(SLOT_COUNT).map((slot) => (
          <Button
            key={slot}
            size="sm"
            variant={picker.slotNumber === slot ? 'secondary' : 'outline'}
            aria-pressed={picker.slotNumber === slot}
            disabled={picker.tillNumber === null || picker.isSlotTaken(slot)}
            onClick={() => picker.setSlotNumber(slot)}
          >
            Slot {slot}
          </Button>
        ))}
      </div>
      <Button
        disabled={starting || picker.choice === null}
        onClick={() => {
          if (picker.choice) onStart(picker.choice);
        }}
      >
        Start shift
      </Button>
    </div>
  );
}
