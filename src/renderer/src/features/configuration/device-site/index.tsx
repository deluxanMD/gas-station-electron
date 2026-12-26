import type { JSX } from 'react';
import { SelectField } from '@/components/select-field';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDeviceSite } from './hooks';

export function DeviceSiteCard(): JSX.Element {
  const { sites, siteId, choose, error } = useDeviceSite();

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Site</CardTitle>
        <p className="text-sm text-muted-foreground">
          The station this computer is at. Its shifts, dips and deliveries are
          saved under it; until you choose, under the first site.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <SelectField
          label="This computer's site"
          value={siteId}
          options={sites
            .filter((s) => s.active)
            .map((s) => ({ value: String(s.id), label: s.name }))}
          onValueChange={choose}
        />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
