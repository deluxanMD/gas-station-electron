import { useState, type JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FuelProduct, PRODUCT_LABELS } from '@/features/dispatch/constants';
import { formatInstant, formatLitres } from '@/features/dispatch/format';
import type { SiteTank } from '@/features/dispatch/types';
import { EMPTY_COMPARTMENT } from '../constants';
import { compartmentProblem, isUsed, roomFor } from '../plan';
import type { CompartmentDraft } from '../types';
import type { SiteFillProps } from './types';

// A site may have several tanks of one fuel.
const total = (
  tanks: SiteTank[],
  product: FuelProduct,
  field: 'capacityLitres' | 'safeFillLitres',
): number | null => {
  const mine = tanks.filter((t) => t.product === product);
  return mine.length === 0 ? null : mine.reduce((sum, t) => sum + t[field], 0);
};

export function SiteFill({
  forecast,
  tanks,
  load,
  loads,
  capacities,
  forecasts,
  onSave,
  onClose,
}: SiteFillProps): JSX.Element {
  const siteId = String(forecast.siteId);
  // Nothing reaches the load until Done.
  const [compartments, setCompartments] = useState(load.compartments);
  const [problem, setProblem] = useState<string | null>(null);
  const edited = loads.map((l) =>
    l.key === load.key ? { ...load, compartments } : l,
  );
  const room = (
    product: FuelProduct,
    except?: CompartmentDraft,
  ): number | null =>
    roomFor(forecasts, edited, forecast.siteId, product, except);
  // Empty, or already bound for this site. The others are taken.
  const available = compartments
    .map((compartment, index) => ({ compartment, index }))
    .filter(({ compartment: c }) => !isUsed(c) || c.siteId === siteId);

  const change = (index: number, next: CompartmentDraft): void => {
    setProblem(null);
    setCompartments((all) => all.map((c, i) => (i === index ? next : c)));
  };

  const save = (): void => {
    for (const { compartment: c, index } of available) {
      if (!isUsed(c) || c.product === '') continue;
      const wrong = compartmentProblem(
        c,
        capacities[index],
        room(c.product, c),
      );
      if (wrong) return setProblem(`Compartment ${index + 1}: ${wrong}`);
    }
    onSave({ ...load, compartments });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl bg-card text-card-foreground sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{forecast.siteName}</DialogTitle>
          <DialogDescription>
            Last dip: {formatInstant(forecast.lastDipAt)}
          </DialogDescription>
        </DialogHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tank</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Safe fill</TableHead>
              <TableHead>90% ullage</TableHead>
              <TableHead>Room left</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Object.values(FuelProduct).map((product) => (
              <TableRow key={product}>
                <TableCell className="font-medium">
                  {PRODUCT_LABELS[product]}
                </TableCell>
                <TableCell>
                  {formatLitres(total(tanks, product, 'capacityLitres'))}
                </TableCell>
                <TableCell>
                  {formatLitres(total(tanks, product, 'safeFillLitres'))}
                </TableCell>
                <TableCell>
                  {formatLitres(
                    forecast.tanks.find((t) => t.product === product)
                      ?.dipUllage90Litres ?? null,
                  )}
                </TableCell>
                <TableCell>{formatLitres(room(product))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <h3 className="text-sm font-medium">Available compartments</h3>
        {available.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No compartment is free in this load.
          </p>
        ) : null}
        {available.map(({ compartment, index }) => {
          const name = `Compartment ${index + 1}`;
          return (
            <fieldset
              key={index}
              className="grid items-end gap-3 rounded-md border border-border p-3 sm:grid-cols-2"
            >
              <legend className="px-1 text-sm font-medium">
                {name} · holds {formatLitres(capacities[index])}
              </legend>
              <SelectField
                label="Fuel"
                aria-label={`${name} fuel`}
                value={compartment.product}
                placeholder="Empty"
                options={Object.values(FuelProduct).map((p) => ({
                  value: p,
                  label: PRODUCT_LABELS[p],
                  disabled: !room(p, compartment),
                }))}
                onValueChange={(value) =>
                  change(
                    index,
                    value
                      ? {
                          ...compartment,
                          product: value as FuelProduct,
                          siteId,
                        }
                      : { ...EMPTY_COMPARTMENT },
                  )
                }
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`litres-${load.key}-${index}`}>Litres</Label>
                <Input
                  id={`litres-${load.key}-${index}`}
                  aria-label={`${name} litres`}
                  type="number"
                  min="0"
                  disabled={!compartment.product}
                  value={compartment.litres}
                  onChange={(e) =>
                    change(index, { ...compartment, litres: e.target.value })
                  }
                />
              </div>
            </fieldset>
          );
        })}
        {problem ? (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
