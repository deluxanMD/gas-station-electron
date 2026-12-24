import { PRODUCT_LABELS } from '@/features/dispatch/constants';
import { formatLitres } from '@/features/dispatch/format';
import type { Trip } from '@/features/dispatch/types';

// What the dispatcher sends the driver by hand, until the app can send it itself.
export function driverMessage(trip: Trip): string {
  const loads = trip.loads.flatMap((load) => [
    `Load ${load.sequence}: pick up at ${load.terminal}`,
    ...load.compartments.map(
      (c) =>
        `  Comp ${c.compartmentNumber}: ${formatLitres(c.plannedLitres)} ${PRODUCT_LABELS[c.product]} to ${c.siteName}`,
    ),
  ]);
  return [
    `${trip.driverName}, delivery on ${trip.plannedDate}`,
    `Truck ${trip.truckUnit}, trailer ${trip.trailerUnit}, from ${trip.origin}`,
    ...loads,
    'Return home after the last load.',
  ].join('\n');
}
