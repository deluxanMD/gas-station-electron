import { apiRequest } from '@/lib/api';
import type { TripStatus } from './constants';
import type {
  CreateTripRequest,
  Driver,
  DriverHours,
  Outage,
  Site,
  SiteForecast,
  Trailer,
  Trip,
  Truck,
} from './types';

// Dispatch needs the server: room in the tanks and who is on the road cannot be judged from a saved copy.
async function send<T>(
  path: string,
  method?: 'POST' | 'PUT',
  body?: unknown,
): Promise<T> {
  const response = await apiRequest<{ data: T }>(
    path,
    method ? { method, body: JSON.stringify(body) } : undefined,
  );
  return response.data;
}

export const fetchForecasts = (): Promise<SiteForecast[]> =>
  send('dispatch-forecasts');

export const fetchSites = (): Promise<Site[]> => send('sites');
export const fetchDrivers = (): Promise<Driver[]> => send('drivers');
export const fetchTrucks = (): Promise<Truck[]> => send('trucks');
export const fetchTrailers = (): Promise<Trailer[]> => send('trailers');

// Adds a record when it has no id yet, otherwise changes that one.
export const saveRecord = (
  resource: 'sites' | 'drivers' | 'trucks' | 'trailers',
  id: number | null,
  body: object,
): Promise<unknown> =>
  id === null
    ? send(resource, 'POST', body)
    : send(`${resource}/${id}`, 'PUT', body);

// Refused for a truck or trailer that a trip names: that one can only be switched off.
export const deleteRecord = async (
  resource: 'trucks' | 'trailers',
  id: number,
): Promise<void> => {
  await apiRequest(`${resource}/${id}`, { method: 'DELETE' });
};

export const fetchOutages = (): Promise<Outage[]> => send('equipment-outages');

export const createOutage = (body: Omit<Outage, 'id'>): Promise<Outage> =>
  send('equipment-outages', 'POST', body);

export const endOutage = (id: number, toDate: string): Promise<Outage> =>
  send(`equipment-outages/${id}`, 'PUT', { toDate });

export const removeOutage = async (id: number): Promise<void> => {
  await apiRequest(`equipment-outages/${id}`, { method: 'DELETE' });
};

export const fetchTrips = (from: string, to: string): Promise<Trip[]> =>
  send(`dispatch-trips?from=${from}&to=${to}`);

export const fetchDriverHours = (
  from: string,
  to: string,
): Promise<DriverHours[]> =>
  send(`dispatch-trips/driver-hours?from=${from}&to=${to}`);

export const createTrip = (body: CreateTripRequest): Promise<Trip> =>
  send('dispatch-trips', 'POST', body);

export const setTripStatus = (id: number, status: TripStatus): Promise<Trip> =>
  send(`dispatch-trips/${id}/status`, 'PUT', { status });

export const adjustTrip = (
  id: number,
  reason: string,
  compartments: { compartmentId: number; deliveredLitres: number }[],
): Promise<Trip> =>
  send(`dispatch-trips/${id}/adjustments`, 'POST', { reason, compartments });

// Every active site when none are named.
export const requestDips = (siteIds?: number[]): Promise<unknown> =>
  send('dip-requests', 'POST', { siteIds });
