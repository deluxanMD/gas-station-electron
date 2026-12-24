import { useState, type JSX } from 'react';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { setTripStatus } from '@/features/dispatch/api';
import {
  PRODUCT_LABELS,
  STATUS_LABELS,
  TripStatus,
} from '@/features/dispatch/constants';
import { formatInstant, formatLitres } from '@/features/dispatch/format';
import { useAction } from '@/features/dispatch/hooks';
import { AdjustForm } from './adjust-form';
import { driverMessage } from './message';
import type { TripCardProps } from './types';

export function TripCard({ trip, onChanged }: TripCardProps): JSX.Element {
  const [adjusting, setAdjusting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showMessage, setShowMessage] = useState(false);
  const action = useAction();
  const change = async (status: TripStatus): Promise<void> => {
    if (await action.run(() => setTripStatus(trip.id, status))) onChanged();
    setCancelling(false);
  };
  const open =
    trip.status === TripStatus.Planned || trip.status === TripStatus.InProgress;
  const message = driverMessage(trip);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>
          {trip.plannedDate} · {trip.driverName} · truck {trip.truckUnit} /
          trailer {trip.trailerUnit}
        </CardTitle>
        <span className="rounded-md bg-muted px-3 py-1 text-sm font-semibold">
          {STATUS_LABELS[trip.status]}
        </span>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          From {trip.origin} · Started {formatInstant(trip.startedAt)} · Ended{' '}
          {formatInstant(trip.endedAt)}
        </p>
        {trip.loads.map((load) => (
          <div key={load.sequence} className="text-sm">
            <p className="font-medium">
              Load {load.sequence} from {load.terminal}
            </p>
            <ul>
              {load.compartments.map((c) => (
                <li key={c.id}>
                  Compartment {c.compartmentNumber}:{' '}
                  {formatLitres(c.plannedLitres)} {PRODUCT_LABELS[c.product]} to{' '}
                  {c.siteName}
                  {c.deliveredLitres === null
                    ? ''
                    : ` · delivered ${formatLitres(c.deliveredLitres)} (${c.adjustmentReason})`}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {trip.status === TripStatus.Planned ? (
            <Button
              disabled={action.busy}
              onClick={() => void change(TripStatus.InProgress)}
            >
              Start trip
            </Button>
          ) : null}
          {trip.status === TripStatus.InProgress ? (
            <Button
              disabled={action.busy}
              onClick={() => void change(TripStatus.Completed)}
            >
              Complete trip
            </Button>
          ) : null}
          {trip.status === TripStatus.InProgress ||
          trip.status === TripStatus.Completed ? (
            <Button variant="outline" onClick={() => setAdjusting(true)}>
              Adjust delivery
            </Button>
          ) : null}
          {open ? (
            <>
              <Button
                variant="outline"
                onClick={() => setShowMessage((v) => !v)}
              >
                Driver message
              </Button>
              <Button variant="outline" onClick={() => setCancelling(true)}>
                Cancel trip
              </Button>
            </>
          ) : null}
        </div>
        {showMessage ? (
          <div className="space-y-2 rounded-md border border-border p-3 text-sm">
            <p className="text-muted-foreground">
              The app does not send this yet. Copy it to{' '}
              {[trip.driverPhone, trip.driverEmail]
                .filter(Boolean)
                .join(' or ') || 'the driver (no phone or email on file)'}
              .
            </p>
            <textarea
              readOnly
              aria-label="Driver message"
              rows={message.split('\n').length}
              value={message}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-md border border-input bg-muted p-2 font-mono text-xs"
            />
          </div>
        ) : null}
        {adjusting ? (
          <AdjustForm
            trip={trip}
            onDone={(saved) => {
              setAdjusting(false);
              if (saved) onChanged();
            }}
          />
        ) : null}
        {action.error ? (
          <p role="alert" className="text-sm text-destructive">
            {action.error}
          </p>
        ) : null}
        <Modal
          open={cancelling}
          onOpenChange={setCancelling}
          title="Cancel this trip?"
          description="A cancelled trip cannot be reopened."
          approveLabel="Cancel trip"
          cancelLabel="Keep trip"
          approveVariant="destructive"
          isApproving={action.busy}
          onApprove={() => void change(TripStatus.Cancelled)}
        />
      </CardContent>
    </Card>
  );
}
