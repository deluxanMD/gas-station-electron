import type { JSX } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDuration } from '@/features/dispatch/format';
import { Loaded } from '@/features/dispatch/load-state';
import { DAYS_BACK } from './constants';
import { useTrips } from './hooks';
import { TripCard } from './trip-card';

export function Trips(): JSX.Element {
  const load = useTrips();

  return (
    <Loaded load={load}>
      {({ trips, hours }) => (
        <div className="max-w-4xl space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Driver hours, last {DAYS_BACK} days</CardTitle>
            </CardHeader>
            <CardContent>
              {hours.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No completed trips yet.
                </p>
              ) : (
                <ul className="text-sm">
                  {hours.map((h) => (
                    <li key={h.driverId}>
                      {h.driverName}: {formatDuration(h.minutes)} over {h.trips}{' '}
                      {h.trips === 1 ? 'trip' : 'trips'}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          {trips.length === 0 ? (
            <p className="text-muted-foreground">No trips planned.</p>
          ) : null}
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} onChanged={load.reload} />
          ))}
        </div>
      )}
    </Loaded>
  );
}
