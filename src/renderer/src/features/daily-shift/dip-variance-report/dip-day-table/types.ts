import type {
  DipDay,
  DipDayFigures,
  DipProductId,
  DipRowFigures,
  MissingFuelShift,
} from '@/features/daily-shift/dip-variance-report/types';

export interface DipDayTableProps {
  day: DipDay;
  figures: DipDayFigures;
  // Shifts of the day that have not submitted fuel, so the dispensed volume is incomplete.
  missingFuel: MissingFuelShift[];
}

export interface DipProduct {
  id: DipProductId;
  label: string;
  // Premium grades without a tank of their own only record what was sold.
  hasTank: boolean;
}

export interface DipColumn {
  id: keyof DipRowFigures;
  label: string;
  unit: 'litres' | '%';
  // Worked out from the others, so shown shaded.
  kind: 'recorded' | 'calculated';
}
