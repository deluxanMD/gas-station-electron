import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TillAssignmentProps } from './types';

// The one till of a submitted shift, chosen from the shop's tills. Other shifts may have the same one.
export function TillAssignment({
  card: { number, shift },
  tills,
  assigning,
  onAssign,
}: TillAssignmentProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const name = `Shift ${number}`;
  const till = shift.assignedTill;
  // Only the server knows assigned tills, so a shift not sent yet cannot have one.
  const unsent = shift.id === null;

  return (
    <div className="flex flex-col gap-2 border-t border-border p-2">
      {till === null ? null : (
        <div className="flex items-center justify-between gap-1 rounded-md bg-muted px-2 py-1 text-xs">
          <span className="font-medium">Till {till}</span>
          <button
            type="button"
            aria-label={`Remove Till ${till} from ${name}`}
            disabled={assigning}
            onClick={() => onAssign(shift, null)}
            className="rounded px-1 text-muted-foreground hover:text-destructive disabled:opacity-50"
          >
            ×
          </button>
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${till === null ? 'Assign a till to' : 'Change the till of'} ${name}`}
        aria-expanded={open}
        disabled={assigning || unsent || tills.status !== 'ready'}
        onClick={() => setOpen((value) => !value)}
      >
        {till === null ? '+ Assign till' : 'Change till'}
      </Button>
      {unsent ? (
        <p className="text-xs text-muted-foreground">Waiting to be sent</p>
      ) : null}
      {open && tills.status === 'ready' ? (
        <ul
          aria-label={`Tills for ${name}`}
          className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto"
        >
          {tills.numbers.map((option) => (
            <li key={option}>
              <button
                type="button"
                aria-pressed={option === till}
                disabled={assigning}
                onClick={() => {
                  setOpen(false);
                  if (option !== till) onAssign(shift, option);
                }}
                className={cn(
                  'w-full rounded-md border border-border px-2 py-1 text-xs hover:bg-accent disabled:opacity-50',
                  option === till && 'bg-accent font-medium',
                )}
              >
                Till {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
