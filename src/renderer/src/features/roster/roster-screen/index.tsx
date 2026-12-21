import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TillBoard } from '@/features/roster/till-board';
import { TillSetting } from '@/features/roster/till-setting';
import { useRoster } from './hooks';
import type { RosterScreenProps } from './types';

export function RosterScreen({ onExit }: RosterScreenProps): JSX.Element {
  const roster = useRoster();
  const { state } = roster;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-light">Shift Roster</h1>
        <Button variant="outline" onClick={onExit}>
          Back to home
        </Button>
      </div>
      <TillSetting />
      <div className="flex items-center gap-2">
        <Label htmlFor="roster-date">Date</Label>
        <Input
          id="roster-date"
          type="date"
          className="w-48"
          value={roster.date}
          onChange={(event) => {
            if (event.target.value) roster.setDate(event.target.value);
          }}
        />
      </div>
      {state.status === 'loading' ? (
        <p className="text-sm text-muted-foreground">Loading the roster…</p>
      ) : null}
      {state.status === 'error' ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
          <Button variant="outline" onClick={roster.retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {roster.saveError ? (
        <p role="alert" className="text-sm text-destructive">
          {roster.saveError}
        </p>
      ) : null}
      {state.status === 'ready' ? (
        <TillBoard
          date={roster.date}
          cashiers={state.cashiers}
          assignments={state.assignments}
          saving={roster.saving}
          onAssign={roster.assign}
        />
      ) : null}
    </div>
  );
}
