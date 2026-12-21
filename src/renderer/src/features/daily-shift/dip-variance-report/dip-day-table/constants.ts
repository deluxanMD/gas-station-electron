import type { DipColumn, DipProduct } from './types';

export const DIP_PRODUCTS: readonly DipProduct[] = [
  { id: 'reg-e-87', label: 'REG-E 87', hasTank: true },
  { id: 'extr-e-89', label: 'EXTR-E 89', hasTank: false },
  { id: 'supr-e-91', label: 'SUPR-E 91', hasTank: false },
  { id: 'eplus-93', label: 'EPLUS 93', hasTank: true },
  { id: 'diesel', label: 'DIESEL', hasTank: true },
];

export const DIP_COLUMNS: readonly DipColumn[] = [
  {
    id: 'opening',
    label: 'Opening inventory',
    unit: 'litres',
    kind: 'recorded',
  },
  { id: 'delivery', label: 'Fuel delivery', unit: 'litres', kind: 'recorded' },
  {
    id: 'dispensed',
    label: 'Dispensed volume',
    unit: 'litres',
    kind: 'recorded',
  },
  {
    id: 'theoretical',
    label: 'Theoretical dip',
    unit: 'litres',
    kind: 'calculated',
  },
  { id: 'actual', label: 'Actual dip', unit: 'litres', kind: 'recorded' },
  { id: 'variance', label: 'Variance', unit: 'litres', kind: 'calculated' },
  { id: 'variancePct', label: 'Variance %', unit: '%', kind: 'calculated' },
];

// Columns a product without a tank has nothing for.
export const TANK_ONLY_COLUMNS: readonly string[] = [
  'opening',
  'delivery',
  'theoretical',
  'actual',
  'variance',
  'variancePct',
];
