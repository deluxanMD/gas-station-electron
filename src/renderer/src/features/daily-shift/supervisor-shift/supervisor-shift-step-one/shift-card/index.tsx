import type { JSX } from 'react';
import { formatDateTime, formatTime } from '@/lib/utils';
import type { Approvals } from '../types';
import { ShiftDetails } from '../shift-details';
import { TillAssignment } from './till-assignment';
import type { ShiftCardProps } from './types';

function statusOf(
  approvals: Approvals,
  shiftId: number | null,
): { label: string; detail?: string; tone: 'approved' | 'pending' | 'muted' } {
  if (approvals.status === 'loading') {
    return { label: 'Checking status…', tone: 'muted' };
  }
  if (approvals.status === 'unavailable') {
    return { label: 'Status unavailable', tone: 'muted' };
  }
  const approval =
    shiftId === null ? undefined : approvals.byShiftId.get(shiftId);
  return approval
    ? {
        label: 'Approved',
        detail: `by ${approval.approvedBy} · ${formatDateTime(approval.approvedAt)}`,
        tone: 'approved',
      }
    : { label: 'Not approved', tone: 'pending' };
}

// One submitted shift. Its till is assigned underneath, until it is approved.
export function ShiftCard({
  card,
  tills,
  approvals,
  assigning,
  onAssign,
}: ShiftCardProps): JSX.Element {
  const { number, shift } = card;
  const status = statusOf(approvals, shift.id);
  const approved = status.tone === 'approved';

  return (
    <div
      role="group"
      aria-label={`Shift ${number}`}
      className="flex min-w-0 flex-col rounded-lg border border-border bg-card shadow-sm"
    >
      <div className="flex flex-col gap-1 px-3 py-2">
        <span className="text-sm font-medium">Shift {number}</span>
        <span className="truncate text-xs" title={shift.userName}>
          {shift.userName}
        </span>
        {status.detail ? (
          <span className="text-xs text-muted-foreground">{status.detail}</span>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {formatTime(shift.startTime)} –{' '}
          {shift.endTime === null ? 'In progress' : formatTime(shift.endTime)}
        </span>
      </div>
      {approved ? (
        <p className="border-t border-border px-3 py-2 text-xs font-medium">
          Till {shift.assignedTill}
        </p>
      ) : (
        <TillAssignment
          card={card}
          tills={tills}
          assigning={assigning}
          onAssign={onAssign}
        />
      )}
      <div className="flex flex-col px-2 pb-2">
        <ShiftDetails card={card} approvalDetail={status.detail ?? null} />
      </div>
    </div>
  );
}
