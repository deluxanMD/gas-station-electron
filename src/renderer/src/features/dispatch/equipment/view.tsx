import { useState, type JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createOutage, endOutage, removeOutage } from '@/features/dispatch/api';
import { EquipmentType } from '@/features/dispatch/constants';
import { useAction } from '@/features/dispatch/hooks';
import { addDays, localDateString } from '@/lib/date';
import type { EquipmentViewProps } from './types';

export function EquipmentView({
  data,
  onChanged,
}: EquipmentViewProps): JSX.Element {
  const today = localDateString(new Date());
  // "TRUCK:3": one list for both kinds.
  const [chosen, setChosen] = useState('');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const action = useAction();

  const options = [
    ...data.trucks.map((t) => ({
      value: `${EquipmentType.Truck}:${t.id}`,
      label: `Truck ${t.unitNumber}`,
    })),
    ...data.trailers.map((t) => ({
      value: `${EquipmentType.Trailer}:${t.id}`,
      label: `Trailer ${t.unitNumber}`,
    })),
  ];
  const nameOf = (type: EquipmentType, id: number): string =>
    options.find((o) => o.value === `${type}:${id}`)?.label ?? type;

  const save = async (): Promise<void> => {
    const [type, id] = chosen.split(':');
    const saved = await action.run(() =>
      createOutage({
        equipmentType: type as EquipmentType,
        equipmentId: Number(id),
        fromDate,
        toDate: toDate || null,
        reason: reason.trim() || null,
      }),
    );
    if (!saved) {
      return;
    }

    setChosen('');
    setToDate('');
    setReason('');
    onChanged();
  };
  const returnNow = async (id: number): Promise<void> => {
    const yesterday = localDateString(addDays(new Date(), -1));
    if (await action.run(() => endOutage(id, yesterday))) onChanged();
  };
  const remove = async (id: number): Promise<void> => {
    if (await action.run(() => removeOutage(id))) onChanged();
  };

  return (
    <div className="max-w-2xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Take out of rotation</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Truck or trailer"
            value={chosen}
            options={options}
            onValueChange={setChosen}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="outage-reason">Reason</Label>
            <Input
              id="outage-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="outage-from">From</Label>
            <Input
              id="outage-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="outage-to">Until (blank: further notice)</Label>
            <Input
              id="outage-to"
              type="date"
              min={fromDate}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <Button
            className="w-fit"
            disabled={action.busy || !chosen || !fromDate}
            onClick={() => void save()}
          >
            Take out of rotation
          </Button>
        </CardContent>
      </Card>
      {action.error ? (
        <p role="alert" className="text-sm text-destructive">
          {action.error}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Out of rotation</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {data.outages
              .filter((o) => o.toDate === null || o.toDate >= today)
              .map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span>
                    {nameOf(o.equipmentType, o.equipmentId)}: {o.fromDate} to{' '}
                    {o.toDate ?? 'further notice'}
                    {o.reason ? ` · ${o.reason}` : ''}
                  </span>
                  {/* One that has begun ends yesterday; one that has not is simply removed. */}
                  <Button
                    variant="outline"
                    disabled={action.busy}
                    onClick={() =>
                      void (o.fromDate < today ? returnNow(o.id) : remove(o.id))
                    }
                  >
                    {o.fromDate < today ? 'Return to rotation' : 'Remove'}
                  </Button>
                </li>
              ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
