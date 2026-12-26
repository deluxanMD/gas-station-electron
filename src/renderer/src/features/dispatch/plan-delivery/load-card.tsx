import type { JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FuelProduct, PRODUCT_LABELS } from '@/features/dispatch/constants';
import { formatLitres } from '@/features/dispatch/format';
import { roomFor } from './plan';
import type { CompartmentDraft, LoadCardProps } from './types';

export function LoadCard({
  number,
  load,
  capacities,
  loads,
  forecasts,
  onChange,
  onRemove,
}: LoadCardProps): JSX.Element {
  const setCompartment = (
    index: number,
    change: Partial<CompartmentDraft>,
  ): void =>
    onChange({
      ...load,
      compartments: load.compartments.map((c, i) =>
        i === index ? { ...c, ...change } : c,
      ),
    });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Load {number}</CardTitle>
        {onRemove ? (
          <Button variant="outline" onClick={onRemove}>
            Remove load
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex max-w-md flex-col gap-1.5">
          <Label htmlFor={`terminal-${load.key}`}>Fuel pickup terminal</Label>
          <Input
            id={`terminal-${load.key}`}
            value={load.terminal}
            onChange={(e) => onChange({ ...load, terminal: e.target.value })}
          />
        </div>
        {capacities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Choose a trailer to fill its compartments.
          </p>
        ) : null}
        {load.compartments.map((compartment, index) => {
          const { product, siteId } = compartment;
          const room =
            product && siteId
              ? roomFor(forecasts, loads, Number(siteId), product, compartment)
              : null;
          const name = `Compartment ${index + 1}`;
          return (
            <fieldset
              key={index}
              className="grid items-end gap-3 rounded-md border border-border p-3 sm:grid-cols-3"
            >
              <legend className="px-1 text-sm font-medium">
                {name} · holds {formatLitres(capacities[index])}
              </legend>
              <SelectField
                label="Fuel"
                aria-label={`${name} fuel`}
                value={product}
                placeholder="Empty"
                options={Object.values(FuelProduct).map((p) => ({
                  value: p,
                  label: PRODUCT_LABELS[p],
                }))}
                onValueChange={(value) =>
                  setCompartment(index, {
                    product: value as FuelProduct | '',
                    siteId: '',
                  })
                }
              />
              <SelectField
                label="Site"
                aria-label={`${name} site`}
                value={siteId}
                disabled={!product}
                options={forecasts.map((site) => {
                  const left = product
                    ? roomFor(
                        forecasts,
                        loads,
                        site.siteId,
                        product,
                        compartment,
                      )
                    : null;
                  // A site with no ullage for this fuel cannot be chosen.
                  return {
                    value: String(site.siteId),
                    label: `${site.siteName} (${left === null ? 'no dip' : `room ${formatLitres(left)}`})`,
                    disabled: !left,
                  };
                })}
                onValueChange={(value) =>
                  setCompartment(index, { siteId: value })
                }
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`litres-${load.key}-${index}`}>Litres</Label>
                <Input
                  id={`litres-${load.key}-${index}`}
                  aria-label={`${name} litres`}
                  type="number"
                  min="0"
                  value={compartment.litres}
                  aria-invalid={
                    room !== null && Number(compartment.litres) > room
                  }
                  onChange={(e) =>
                    setCompartment(index, { litres: e.target.value })
                  }
                />
              </div>
            </fieldset>
          );
        })}
      </CardContent>
    </Card>
  );
}
