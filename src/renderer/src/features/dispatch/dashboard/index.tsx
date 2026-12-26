import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { fetchForecasts } from '@/features/dispatch/api';
import { PRODUCT_LABELS } from '@/features/dispatch/constants';
import {
  formatDays,
  formatInstant,
  formatLitres,
} from '@/features/dispatch/format';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import { cn } from '@/lib/utils';
import { LOW_DAYS } from './constants';

const isLow = (days: number | null): boolean =>
  days !== null && days <= LOW_DAYS;

export function Dashboard(): JSX.Element {
  const forecasts = useLoad(fetchForecasts);

  return (
    <Loaded load={forecasts}>
      {(sites) => (
        <div className="space-y-4">
          <Button variant="outline" onClick={forecasts.reload}>
            Refresh
          </Button>
          {sites.map((site) => (
            <Card key={site.siteId}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-xl font-semibold">
                  {site.siteName}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Last dip: {formatInstant(site.lastDipAt)}
                  {site.dipRequestedAt ? ' · dip requested' : ''}
                </p>
                {isLow(site.daysToRunout) && (
                  <p className="rounded-md bg-info px-3 py-1 text-sm font-semibold text-info-foreground">
                    Ready to delivery
                  </p>
                )}
                <p
                  className={cn(
                    'rounded-md px-3 py-1 text-sm font-semibold',
                    isLow(site.daysToRunout)
                      ? 'bg-warning text-warning-foreground'
                      : 'bg-muted',
                  )}
                >
                  Days before runout: {formatDays(site.daysToRunout)}
                </p>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tank</TableHead>
                      <TableHead>TC volume</TableHead>
                      <TableHead>90% ullage</TableHead>
                      <TableHead>Average sales per day</TableHead>
                      <TableHead>Days to runout</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {site.tanks.map((tank) => (
                      <TableRow key={tank.product}>
                        <TableCell className="font-medium">
                          {PRODUCT_LABELS[tank.product]}
                        </TableCell>
                        <TableCell>
                          {formatLitres(tank.dipTcVolumeLitres)}
                        </TableCell>
                        <TableCell>
                          {formatLitres(tank.dipUllage90Litres)}
                        </TableCell>
                        <TableCell>
                          {formatLitres(tank.avgDailySalesLitres)}
                        </TableCell>
                        <TableCell>{formatDays(tank.daysToRunout)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </Loaded>
  );
}
