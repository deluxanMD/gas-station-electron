import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SLOT_COUNT, TILL_COUNT } from '@/features/shift/constants';
import type { ShiftWithUser } from '@/features/shift/types';
import { formatDateTime } from '@/lib/utils';
import { useTillBoard } from './hooks';
import type { TillBoardProps } from './types';

const numbers = (count: number): number[] =>
  Array.from({ length: count }, (_, i) => i + 1);

// What actually happened on the till and slot: who started it, and whether they are still working.
function Status({ shift }: { shift: ShiftWithUser | undefined }): JSX.Element {
  if (!shift)
    return <span className="text-xs text-muted-foreground">Not started</span>;
  const working = shift.endTime === null;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs">Worked by {shift.userName}</span>
      <span
        className={
          working
            ? 'w-fit rounded-md bg-success px-2 py-0.5 text-xs text-success-foreground'
            : 'w-fit rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground'
        }
      >
        {working ? 'Working' : 'Finished'}
      </span>
      <span className="text-xs text-muted-foreground">
        {working
          ? `Since ${formatDateTime(shift.startTime)}`
          : `Ended ${formatDateTime(shift.endTime as string)}`}
      </span>
    </div>
  );
}

// Every till of the shop by every slot of the day: who worked it, and whether they still are.
export function TillBoard({
  date,
  cashiers,
  assignments,
  saving,
  onAssign,
}: TillBoardProps): JSX.Element {
  const { state, refresh } = useTillBoard(date);
  const shifts = state.status === 'ready' ? state.shifts : [];
  const find = (till: number, slot: number): ShiftWithUser | undefined =>
    shifts.find(
      (s) =>
        s.tillNumber === till &&
        s.slotNumber === slot &&
        (s.businessDate === null || s.businessDate === date),
    );

  const assigned = (till: number, slot: number): number | null =>
    assignments.find((a) => a.tillNumber === till && a.slotNumber === slot)
      ?.userId ?? null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>All tills</CardTitle>
        <Button size="sm" variant="outline" onClick={refresh}>
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {state.status === 'error' ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
        {state.status === 'loading' ? (
          <p className="text-sm text-muted-foreground">Loading the tills…</p>
        ) : null}
        {state.status === 'ready' ? (
          <Table aria-label="All tills">
            <TableHeader>
              <TableRow>
                <TableHead>Till</TableHead>
                {numbers(SLOT_COUNT).map((slot) => (
                  <TableHead key={slot}>Slot {slot}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {numbers(TILL_COUNT).map((till) => (
                <TableRow key={till}>
                  <TableHead scope="row">Till {till}</TableHead>
                  {numbers(SLOT_COUNT).map((slot) => (
                    <TableCell key={slot} className="align-top">
                      <div className="flex flex-col gap-2">
                        <select
                          aria-label={`Till ${till}, slot ${slot}`}
                          className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                          disabled={saving}
                          value={assigned(till, slot) ?? ''}
                          onChange={(event) =>
                            onAssign(
                              slot,
                              till,
                              event.target.value === ''
                                ? null
                                : Number(event.target.value),
                            )
                          }
                        >
                          <option value="">Nobody</option>
                          {cashiers.map(({ id, userName }) => (
                            <option key={id} value={id}>
                              {userName}
                            </option>
                          ))}
                        </select>
                        <Status shift={find(till, slot)} />
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </CardContent>
    </Card>
  );
}
