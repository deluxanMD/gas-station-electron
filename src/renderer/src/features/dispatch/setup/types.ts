import type { Driver, Site, Trailer, Truck } from '@/features/dispatch/types';

export interface SetupData {
  drivers: Driver[];
  trucks: Truck[];
  trailers: Trailer[];
  sites: Site[];
}
