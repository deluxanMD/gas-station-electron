import type { JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EquipmentType, PRODUCT_LABELS } from '@/features/dispatch/constants';
import { formatLitres } from '@/features/dispatch/format';
import { usePlanForm } from './hooks';
import { LoadCard } from './load-card';
import { isOutOfRotation, unloadTotals } from './plan';
import type { PlanFormProps } from './types';

export function PlanForm({ options, onPlanned }: PlanFormProps): JSX.Element {
  const form = usePlanForm(options, onPlanned);
  const { draft } = form;
  const siteName = (id: number): string =>
    options.forecasts.find((f) => f.siteId === id)?.siteName ?? `Site ${id}`;
  const equipment = (
    type: EquipmentType,
    items: { id: number; unitNumber: string; active: boolean }[],
  ): { value: string; label: string; disabled: boolean }[] =>
    items
      .filter((item) => item.active)
      .map((item) => {
        const out = isOutOfRotation(
          options.outages,
          type,
          item.id,
          draft.plannedDate,
        );
        return {
          value: String(item.id),
          label: out ? `${item.unitNumber} (out of rotation)` : item.unitNumber,
          disabled: out,
        };
      });
  const totals = unloadTotals(draft.loads);

  return (
    <div className="max-w-4xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Trip</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-date">Delivery date</Label>
            <Input
              id="plan-date"
              type="date"
              value={draft.plannedDate}
              onChange={(e) => form.setField('plannedDate', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-origin">Truck origination location</Label>
            <Input
              id="plan-origin"
              value={draft.origin}
              onChange={(e) => form.setField('origin', e.target.value)}
            />
          </div>
          <SelectField
            label="Truck"
            value={draft.truckId}
            options={equipment(EquipmentType.Truck, options.trucks)}
            onValueChange={(value) => form.setField('truckId', value)}
          />
          <SelectField
            label="Trailer"
            value={draft.trailerId}
            options={equipment(EquipmentType.Trailer, options.trailers)}
            onValueChange={form.setTrailer}
          />
          <SelectField
            label="Driver"
            value={draft.driverId}
            options={options.drivers
              .filter((d) => d.active)
              .map((d) => ({ value: String(d.id), label: d.name }))}
            onValueChange={(value) => form.setField('driverId', value)}
          />
        </CardContent>
      </Card>

      {draft.loads.map((load, index) => (
        <LoadCard
          key={load.key}
          number={index + 1}
          load={load}
          loads={draft.loads}
          capacities={form.capacities}
          forecasts={options.forecasts}
          sites={options.sites}
          onChange={form.setLoad}
          onRemove={() => form.removeLoad(load.key)}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          disabled={!form.canAddLoad}
          onClick={form.addLoad}
        >
          Add load
        </Button>
        {draft.driverId && draft.trailerId ? null : (
          <p className="text-sm text-muted-foreground">
            Choose a trailer and a driver to add a load.
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unload by site</CardTitle>
        </CardHeader>
        <CardContent>
          {totals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing loaded yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {totals.map((t) => (
                <li key={`${t.siteId}-${t.product}`}>
                  {siteName(t.siteId)}: {formatLitres(t.litres)}{' '}
                  {PRODUCT_LABELS[t.product]}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        The driver returns home after the last load.
      </p>
      {form.error ? (
        <p role="alert" className="text-sm text-destructive">
          {form.error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button disabled={form.busy} onClick={() => void form.submit()}>
          Save delivery plan
        </Button>
      </div>
    </div>
  );
}
