import type { JSX } from 'react';
import { cn, formatDateTime } from '@/lib/utils';
import type { Approvals } from '../types';
import type { ShiftCardProps } from './types';

function statusOf(
  approvals: Approvals,
  key: string,
): { label: string; detail?: string; tone: 'approved' | 'pending' | 'muted' } {
  if (approvals.status === 'loading') {
    return { label: 'Checking status…', tone: 'muted' };
  }
  if (approvals.status === 'unavailable') {
    return { label: 'Status unavailable', tone: 'muted' };
  }
  const approval = approvals.byKey.get(key);
  return approval
    ? {
        label: 'Approved',
        detail: `by ${approval.approvedBy} · ${formatDateTime(approval.approvedAt)}`,
        tone: 'approved',
      }
    : { label: 'Not approved', tone: 'pending' };
}

// One shift of the day. Picked on its own, like a radio button: one shift is reviewed and finished at a time.
export function ShiftCard({
  slot,
  approvals,
  selected,
  onSelect,
}: ShiftCardProps): JSX.Element {
  const status = statusOf(approvals, slot.key);
  const tills = new Set(slot.shifts.map((s) => s.tillNumber)).size;
  const cashiers = [...new Set(slot.shifts.map((s) => s.userName))];
  const starts = slot.shifts.map((s) => s.startTime).sort();
  const open = slot.shifts.some((s) => s.endTime === null);
  const lastEnd = slot.shifts
    .map((s) => s.endTime)
    .filter((t): t is string => t !== null)
    .sort()
    .pop();

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(slot)}
      className={cn(
        'flex w-64 flex-col gap-2 rounded-lg border bg-card p-4 text-left shadow-sm transition-colors hover:bg-accent',
        selected ? 'border-primary ring-2 ring-primary' : 'border-border',
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-medium">Shift {slot.slotNumber}</span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs font-medium',
            status.tone === 'approved' && 'bg-success text-success-foreground',
            status.tone === 'pending' && 'bg-warning text-warning-foreground',
            status.tone === 'muted' && 'bg-muted text-muted-foreground',
          )}
        >
          {status.label}
        </span>
      </span>
      {status.detail ? (
        <span className="text-xs text-muted-foreground">{status.detail}</span>
      ) : null}
      <span className="text-sm text-muted-foreground">
        {slot.businessDate} · {tills} {tills === 1 ? 'till' : 'tills'}
      </span>
      <span className="text-sm">{cashiers.join(', ')}</span>
      <span className="flex flex-col text-xs text-muted-foreground">
        <span>Started {formatDateTime(starts[0])}</span>
        <span>
          {open || !lastEnd
            ? 'In progress'
            : `Ended ${formatDateTime(lastEnd)}`}
        </span>
      </span>
    </button>
  );
}
