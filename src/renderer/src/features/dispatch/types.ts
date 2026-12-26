import type { EquipmentType, FuelProduct, TripStatus } from './constants';

export interface SiteTank {
  tankNumber: number;
  product: FuelProduct;
  capacityLitres: number;
  safeFillLitres: number;
  bufferLitres: number;
}

export interface Site {
  id: number;
  name: string;
  address: string | null;
  active: boolean;
  tanks: SiteTank[];
}

export interface Driver {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  active: boolean;
}

export interface Truck {
  id: number;
  unitNumber: string;
  plate: string | null;
  active: boolean;
}

export interface Trailer extends Truck {
  compartmentLitres: number[];
}

export interface Outage {
  id: number;
  equipmentType: EquipmentType;
  equipmentId: number;
  fromDate: string;
  toDate: string | null;
  reason: string | null;
}

export interface TankForecast {
  product: FuelProduct;
  volumeLitres: number | null;
  dipTcVolumeLitres: number | null;
  dipUllage90Litres: number | null;
  availableLitres: number | null;
  avgDailySalesLitres: number | null;
  daysToRunout: number | null;
}

export interface SiteForecast {
  siteId: number;
  siteName: string;
  lastDipAt: string | null;
  tanks: TankForecast[];
  daysToRunout: number | null;
  dipRequestedAt: string | null;
}

export interface TripCompartment {
  id: number;
  compartmentNumber: number;
  product: FuelProduct;
  plannedLitres: number;
  deliveredLitres: number | null;
  adjustmentReason: string | null;
  siteId: number;
  siteName: string;
}

export interface TripLoad {
  sequence: number;
  terminal: string;
  compartments: TripCompartment[];
}

export interface Trip {
  id: number;
  plannedDate: string;
  origin: string;
  truckId: number;
  truckUnit: string;
  trailerId: number;
  trailerUnit: string;
  driverId: number;
  driverName: string;
  driverPhone: string | null;
  driverEmail: string | null;
  status: TripStatus;
  startedAt: string | null;
  endedAt: string | null;
  loads: TripLoad[];
}

export interface DriverHours {
  driverId: number;
  driverName: string;
  trips: number;
  minutes: number;
}

export interface CreateTripRequest {
  plannedDate: string;
  origin: string;
  truckId: number;
  trailerId: number;
  driverId: number;
  loads: {
    terminal: string;
    compartments: {
      compartmentNumber: number;
      product: FuelProduct;
      litres: number;
      siteId: number;
    }[];
  }[];
}

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

export interface UseLoad<T> {
  state: LoadState<T>;
  reload: () => void;
}

export interface UseAction {
  busy: boolean;
  error: string | null;
  // Resolves to true when the action succeeded.
  run: (action: () => Promise<unknown>) => Promise<boolean>;
}
