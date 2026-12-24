import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { formatCentsAsAmount } from '@/lib/money';
import { formatDate, formatTime } from '@/lib/utils';
import { CONSOLIDATED_SECTIONS } from '../consolidated-values/constants';
import { useTillValues } from '../till-review/hooks';
import type { ShiftDetailsProps } from './types';

const CELL = 'border-t border-border px-3 py-1.5 text-right tabular-nums';

// Everything entered on the shift. Loaded when opened.
function ShiftValues({ card }: Pick<ShiftDetailsProps, 'card'>): JSX.Element {
  const { shift } = card;
  const values = useTillValues([
    { key: shift.key, tillNumber: shift.assignedTill, shifts: [shift] },
  ]);

  if (values.status === 'loading') {
    return <p className="text-muted-foreground">Loading shift values…</p>;
  }
  if (values.status === 'error') {
    return (
      <p role="alert" className="text-sm text-destructive">
        {values.message}
      </p>
    );
  }
  const own = values.byTill.get(shift.key);

  return (
    <>
      {own && own.incompleteShiftIds.length > 0 ? (
        <p role="alert" className="text-sm text-warning-foreground">
          This shift is missing credit totals, a daily summary, payouts or fuel,
          which count as zero.
        </p>
      ) : null}
      <div className="max-h-[60vh] overflow-auto rounded-md border border-border">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-medium">
                Item
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {shift.assignedTill === null
                  ? 'No till'
                  : `Till ${shift.assignedTill}`}
                <span className="block text-xs font-normal text-muted-foreground">
                  {shift.userName}
                </span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {formatTime(shift.startTime)} –{' '}
                  {shift.endTime === null
                    ? 'In progress'
                    : formatTime(shift.endTime)}
                </span>
              </th>
            </tr>
          </thead>
          {CONSOLIDATED_SECTIONS.map(({ title, rows }) => (
            <tbody key={title}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={2}
                  className="border-t border-border bg-muted/50 px-3 py-1.5 text-left font-medium"
                >
                  {title}
                </th>
              </tr>
              {rows.map(({ label, cents }) => (
                <tr key={label}>
                  <th
                    scope="row"
                    className="border-t border-border px-3 py-1.5 text-left font-normal"
                  >
                    {label}
                  </th>
                  <td className={CELL}>
                    {own ? formatCentsAsAmount(cents(own)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}

export function ShiftDetails({
  card,
  approvalDetail,
}: ShiftDetailsProps): JSX.Element {
  const name = `Shift ${card.number}`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`View ${name}`}
        >
          View shift
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card text-card-foreground sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>
            Business day: {formatDate(card.shift.businessDate as string)}
            {approvalDetail ? ` · Approved ${approvalDetail}` : ''}
          </DialogDescription>
        </DialogHeader>
        <ShiftValues card={card} />
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
