import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SPOT_DIP_ROWS } from './constants';
import { useDipRequest } from './hooks';

export function DipRequestBanner(): JSX.Element | null {
  const { request, values, setValue, submit, busy, error } = useDipRequest();
  if (!request) return null;

  return (
    <Card className="max-w-2xl border-warning">
      <CardHeader>
        <CardTitle>Dispatch has asked for a dip</CardTitle>
        <p className="text-sm text-muted-foreground">
          {request.siteName}: read the tanks now and send the figures in litres.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {SPOT_DIP_ROWS.map(({ product, volume, ullage }) => (
          <div
            key={product}
            className="grid grid-cols-[1fr_2fr_2fr] items-center gap-2"
          >
            <span className="font-medium">{product}</span>
            <Input
              aria-label={`${product} TC volume`}
              placeholder="TC volume"
              inputMode="decimal"
              value={values[volume]}
              onChange={(e) => setValue(volume, e.target.value)}
            />
            <Input
              aria-label={`${product} 90% ullage`}
              placeholder="90% ullage"
              inputMode="decimal"
              value={values[ullage]}
              onChange={(e) => setValue(ullage, e.target.value)}
            />
          </div>
        ))}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button disabled={busy} onClick={() => void submit()}>
          Send dip
        </Button>
      </CardContent>
    </Card>
  );
}
