import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { adjustTrip } from '@/features/dispatch/api';
import { PRODUCT_LABELS } from '@/features/dispatch/constants';
import { useAction } from '@/features/dispatch/hooks';
import type { AdjustFormProps } from './types';

export function AdjustForm({ trip, onDone }: AdjustFormProps): JSX.Element {
  const compartments = trip.loads.flatMap((load) =>
    load.compartments.map((c) => ({ ...c, sequence: load.sequence })),
  );
  const [litres, setLitres] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      compartments.map((c) => [
        c.id,
        String(c.deliveredLitres ?? c.plannedLitres),
      ]),
    ),
  );
  const [reason, setReason] = useState('');
  const action = useAction();
  const invalid = compartments.some(
    (c) => litres[c.id].trim() === '' || !(Number(litres[c.id]) >= 0),
  );

  const save = async (): Promise<void> => {
    const saved = await action.run(() =>
      adjustTrip(
        trip.id,
        reason.trim(),
        compartments.map((c) => ({
          compartmentId: c.id,
          deliveredLitres: Number(litres[c.id]),
        })),
      ),
    );
    if (saved) onDone(true);
  };

  return (
    <div className="space-y-3 rounded-md border border-border p-3">
      {compartments.map((c) => (
        <div key={c.id} className="grid grid-cols-[2fr_1fr] items-center gap-3">
          <Label htmlFor={`delivered-${c.id}`}>
            Load {c.sequence}, compartment {c.compartmentNumber}:{' '}
            {PRODUCT_LABELS[c.product]} to {c.siteName}
          </Label>
          <Input
            id={`delivered-${c.id}`}
            type="number"
            min="0"
            value={litres[c.id]}
            onChange={(e) =>
              setLitres((all) => ({ ...all, [c.id]: e.target.value }))
            }
          />
        </div>
      ))}
      <Label htmlFor={`reason-${trip.id}`}>Reason</Label>
      <Input
        id={`reason-${trip.id}`}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      {action.error ? (
        <p role="alert" className="text-sm text-destructive">
          {action.error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button
          disabled={action.busy || invalid || reason.trim() === ''}
          onClick={() => void save()}
        >
          Save actual delivery
        </Button>
        <Button variant="outline" onClick={() => onDone(false)}>
          Close
        </Button>
      </div>
    </div>
  );
}
