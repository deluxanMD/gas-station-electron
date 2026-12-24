// Litres in each of the three tanks (or delivered to them): 89 and 91 are blended from the 87 and 93 tanks.
export interface TankVolumes {
  regular: number;
  premium: number;
  diesel: number;
}

// Litres sold per grade.
export interface DispensedVolumes {
  reg87: number;
  extra89: number;
  supr91: number;
  plus93: number;
  diesel: number;
}

// A shift of the day whose cashier has not submitted the fuel record, so its sales are missing from the day's figures.
export interface MissingFuelShift {
  // Null when it has not been assigned to one of the day's shifts yet.
  slotNumber: number | null;
  tillNumber: number;
  // Login name of the cashier.
  cashier: string;
  // Still being worked, so the record may simply not be due yet.
  open: boolean;
}

// One business day as GET /fuel-variance sends it.
export interface FuelVarianceDay {
  // YYYY-MM-DD.
  businessDate: string;
  dispensed: DispensedVolumes;
  delivered: TankVolumes;
  // Null when no dip was recorded that day.
  dip: TankVolumes | null;
  missingFuel: MissingFuelShift[];
}

export interface FuelVarianceResponse {
  data: FuelVarianceDay[];
}

// What the supervisor has typed in the earlier steps but not saved yet: it belongs in the report for the shift day.
export interface PendingDayEntries {
  delivery: TankVolumes | null;
  dip: TankVolumes | null;
}

export interface DipVarianceReportProps {
  // The business day of the shift being reviewed; the report shows it and the two days before.
  businessDate: string;
  pending?: PendingDayEntries;
}

export interface DipDay {
  // Local business date, YYYY-MM-DD.
  date: string;
  // Human heading such as "Today".
  label: string;
  // Long date shown beside the heading.
  displayDate: string;
  // The day before, whose dip is this day's opening stock.
  previousDate: string;
  // The day of the shift being reviewed.
  isSelected: boolean;
}

export type DipProductId =
  'reg-e-87' | 'extr-e-89' | 'supr-e-91' | 'eplus-93' | 'diesel';

// Litres, except `variancePct`. Null where there is nothing to show (no tank, or no dip recorded to compare).
export interface DipRowFigures {
  opening: number | null;
  delivery: number | null;
  dispensed: number;
  theoretical: number | null;
  actual: number | null;
  variance: number | null;
  // Variance as a percentage of what was dispensed.
  variancePct: number | null;
}

export type DipDayFigures = Record<DipProductId, DipRowFigures>;

export type DipVarianceState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; days: FuelVarianceDay[] };

export interface UseDipVariance {
  days: DipDay[];
  state: DipVarianceState;
  retry: () => void;
}
