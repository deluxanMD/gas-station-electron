import type { DipProductId } from './types';

export const DIP_DAY_COUNT = 3;

// The days the report is laid out for, newest first, relative to today.
export const DAY_LABELS = ['Today', 'Yesterday'] as const;

// 89 and 91 have no tank of their own: they are blended at the pump from the 87 and 93 tanks (89 is two parts 87 to
// one part 93, 91 the other way round). Checked against the Greenbook sheet's theoretical dips.
export const BLEND_SHARES = {
  extra89: { regular: 2 / 3, premium: 1 / 3 },
  supr91: { regular: 1 / 3, premium: 2 / 3 },
} as const;

export const TANK_PRODUCT_IDS: readonly DipProductId[] = [
  'reg-e-87',
  'eplus-93',
  'diesel',
];
