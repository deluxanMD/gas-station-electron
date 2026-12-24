import { fetchDriverHours, fetchTrips } from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import type { UseLoad } from '@/features/dispatch/types';
import { addDays, localDateString } from '@/lib/date';
import { DAYS_AHEAD, DAYS_BACK } from './constants';
import type { TripsData } from './types';

async function fetchTripsData(): Promise<TripsData> {
  const today = new Date();
  const from = localDateString(addDays(today, -DAYS_BACK));
  const to = localDateString(addDays(today, DAYS_AHEAD));
  const [trips, hours] = await Promise.all([
    fetchTrips(from, to),
    fetchDriverHours(from, to),
  ]);
  return { trips, hours };
}

export const useTrips = (): UseLoad<TripsData> => useLoad(fetchTripsData);
