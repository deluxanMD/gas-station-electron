import { FuelProduct } from '@/features/dispatch/constants';
import type { TankFields } from './types';

// The API's limits.
export const MAX_TANKS_PER_SITE = 12;
export const MAX_TANK_LITRES = 500_000;

export const PRODUCT_OPTIONS = [
  { value: FuelProduct.Regular, label: 'Regular (87)' },
  { value: FuelProduct.Premium, label: 'Premium' },
  { value: FuelProduct.Diesel, label: 'Diesel' },
];

export const EMPTY_TANK: Omit<TankFields, 'tankNumber'> = {
  product: FuelProduct.Regular,
  capacityLitres: '',
  safeFillLitres: '',
  bufferLitres: '',
};

// A new site starts with the usual three tanks.
export const DEFAULT_TANKS: TankFields[] = Object.values(FuelProduct).map(
  (product, index) => ({
    ...EMPTY_TANK,
    tankNumber: String(index + 1),
    product,
  }),
);
