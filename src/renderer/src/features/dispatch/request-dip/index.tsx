import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchForecasts, requestDips } from '@/features/dispatch/api';
import { formatInstant } from '@/features/dispatch/format';
import { useAction, useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';

export function RequestDip(): JSX.Element {
  const load = useLoad(fetchForecasts);
  const action = useAction();
  const [sent, setSent] = useState(false);
  const request = async (siteIds?: number[]): Promise<void> => {
    setSent(false);
    if (!(await action.run(() => requestDips(siteIds)))) {
      return;
    }

    setSent(true);
    load.reload();
  };

  return (
    <Loaded load={load}>
      {(sites) => (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Request Dip</CardTitle>
            <p className="text-sm text-muted-foreground">
              The site&apos;s supervisor or manager sees the request on their
              home screen until a new dip is entered.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button disabled={action.busy} onClick={() => void request()}>
              Request dip from all sites
            </Button>
            <ul className="divide-y divide-border">
              {sites.map((site) => (
                <li
                  key={site.siteId}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div>
                    <p className="font-medium">{site.siteName}</p>
                    <p className="text-sm text-muted-foreground">
                      Last dip: {formatInstant(site.lastDipAt)}
                      {site.dipRequestedAt
                        ? ` · requested ${formatInstant(site.dipRequestedAt)}`
                        : ''}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    aria-label={`Request dip from ${site.siteName}`}
                    disabled={action.busy || site.dipRequestedAt !== null}
                    onClick={() => void request([site.siteId])}
                  >
                    {site.dipRequestedAt ? 'Requested' : 'Request dip'}
                  </Button>
                </li>
              ))}
            </ul>
            {sent ? (
              <p role="status" className="text-sm text-muted-foreground">
                Request sent.
              </p>
            ) : null}
            {action.error ? (
              <p role="alert" className="text-sm text-destructive">
                {action.error}
              </p>
            ) : null}
          </CardContent>
        </Card>
      )}
    </Loaded>
  );
}
