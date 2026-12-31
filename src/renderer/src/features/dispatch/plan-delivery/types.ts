import type { FuelProduct } from '@/features/dispatch/constants';
import type {
  Driver,
  Outage,
  Site,
  SiteForecast,
  Trailer,
  Truck,
} from '@/features/dispatch/types';

// What is typed for one compartment; empty strings until chosen.
export interface CompartmentDraft {
  product: FuelProduct | '';
  siteId: string;
  litres: string;
}

export interface LoadDraft {
  // Stable list key.
  key: string;
  terminal: string;
  // By compartment, first compartment first.
  compartments: CompartmentDraft[];
}

export interface PlanDraft {
  plannedDate: string;
  origin: string;
  truckId: string;
  trailerId: string;
  driverId: string;
  loads: LoadDraft[];
}

export interface PlanOptions {
  drivers: Driver[];
  trucks: Truck[];
  trailers: Trailer[];
  outages: Outage[];
  forecasts: SiteForecast[];
  sites: Site[];
}

export interface PlanDeliveryProps {
  onPlanned: () => void;
}

export interface PlanFormProps extends PlanDeliveryProps {
  options: PlanOptions;
}

export interface LoadCardProps {
  number: number;
  load: LoadDraft;
  capacities: number[];
  loads: LoadDraft[];
  forecasts: SiteForecast[];
  sites: Site[];
  onChange: (load: LoadDraft) => void;
  onRemove: () => void;
}
