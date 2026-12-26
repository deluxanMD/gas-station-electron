import type { DriverHours, Trip } from '@/features/dispatch/types';

export interface TripsData {
  trips: Trip[];
  hours: DriverHours[];
}

export interface TripCardProps {
  trip: Trip;
  onChanged: () => void;
}

export interface AdjustFormProps {
  trip: Trip;
  onDone: (saved: boolean) => void;
}
