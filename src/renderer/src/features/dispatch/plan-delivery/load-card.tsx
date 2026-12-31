import { useState, type JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FuelProduct, PRODUCT_LABELS } from '@/features/dispatch/constants';
import { formatLitres } from '@/features/dispatch/format';
import { EMPTY_COMPARTMENT } from './constants';
import { isUsed, roomFor } from './plan';
import { SiteFill } from './site-fill';
import type { LoadCardProps } from './types';

export function LoadCard({
  number,
  load,
  capacities,
  loads,
  forecasts,
  sites,
  onChange,
  onRemove,
}: LoadCardProps): JSX.Element {
  const [fillingSiteId, setFillingSiteId] = useState<number | null>(null);
  const filling = forecasts.find((f) => f.siteId === fillingSiteId);
  const siteName = (id: string): string =>
    forecasts.find((f) => String(f.siteId) === id)?.siteName ?? `Site ${id}`;
  const clear = (index: number): void =>
    onChange({
      ...load,
      compartments: load.compartments.map((c, i) =>
        i === index ? { ...EMPTY_COMPARTMENT } : c,
      ),
    });

  // A site that can take no fuel cannot be chosen, unless this load already goes there.
  const siteOptions = forecasts.map((site) => {
    const id = String(site.siteId);
    const rooms = Object.values(FuelProduct).map((product) =>
      roomFor(forecasts, loads, site.siteId, product),
    );
    const full = !rooms.some(Boolean);
    let note = full ? ' (no room)' : '';
    if (rooms.every((room) => room === null)) note = ' (no dip)';
    const planned = load.compartments.some((c) => c.siteId === id);
    return {
      value: id,
      label: `${site.siteName}${note}`,
      disabled: full && !planned,
    };
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Load {number}</CardTitle>
        <Button variant="outline" onClick={onRemove}>
          Remove load
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`terminal-${load.key}`}>Fuel pickup terminal</Label>
            <Input
              id={`terminal-${load.key}`}
              value={load.terminal}
              onChange={(e) => onChange({ ...load, terminal: e.target.value })}
            />
          </div>
          <SelectField
            label="Site"
            value=""
            placeholder="Choose a site to fill…"
            options={siteOptions}
            onValueChange={(value) =>
              setFillingSiteId(value ? Number(value) : null)
            }
          />
        </div>
        {load.compartments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Choose a trailer to fill its compartments.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border text-sm">
            {load.compartments.map((c, index) => (
              <li
                key={index}
                className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span>
                  <span className="font-medium">Compartment {index + 1}</span> ·
                  holds {formatLitres(capacities[index])}
                  {isUsed(c) && c.product !== ''
                    ? ` · ${formatLitres(Number(c.litres))} ${PRODUCT_LABELS[c.product]} to ${siteName(c.siteId)}`
                    : ' · empty'}
                </span>
                {isUsed(c) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Empty compartment ${index + 1}`}
                    onClick={() => clear(index)}
                  >
                    Empty
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {filling ? (
          <SiteFill
            forecast={filling}
            tanks={sites.find((s) => s.id === filling.siteId)?.tanks ?? []}
            load={load}
            loads={loads}
            capacities={capacities}
            forecasts={forecasts}
            onClose={() => setFillingSiteId(null)}
            onSave={(next) => {
              onChange(next);
              setFillingSiteId(null);
            }}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
