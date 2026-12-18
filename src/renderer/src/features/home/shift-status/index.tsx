import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { ShiftPicker } from '@/features/home/shift-picker';
import { formatDateTime } from '@/lib/utils';
import type { ShiftStatusProps } from './types';

export function ShiftStatus({
  current,
  onStart,
  starting,
  startError,
  taken,
  onRetry,
}: ShiftStatusProps): JSX.Element {
  switch (current.status) {
    case 'loading':
      return (
        <span className="text-sm text-sidebar-foreground/80">
          Checking your shift…
        </span>
      );
    case 'error':
      return (
        <div className="flex items-center gap-3">
          <span role="alert" className="text-sm text-sidebar-foreground/80">
            {current.message}
          </span>
          <Button variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      );
    case 'none':
      return (
        <div className="flex items-center gap-3">
          {startError ? (
            <span role="alert" className="text-sm text-sidebar-foreground/80">
              {startError}
            </span>
          ) : null}
          <ShiftPicker taken={taken} starting={starting} onStart={onStart} />
        </div>
      );
    case 'open':
      return (
        <span className="text-sm text-sidebar-foreground/80">
          {current.shift.tillNumber === null ||
          current.shift.slotNumber === null
            ? ''
            : `Till ${current.shift.tillNumber}, slot ${current.shift.slotNumber} · `}
          Shift started at {formatDateTime(current.shift.startTime)}
        </span>
      );
  }
}
