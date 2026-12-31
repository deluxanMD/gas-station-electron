import type { ModuleId } from '@/features/auth/types';

export const MODULES = [
  { id: 'cash-management', title: 'Cash Management' },
  { id: 'daily-shift', title: 'Daily Shift' },
  { id: 'configuration', title: 'Configuration' },
  { id: 'wetstock-management', title: 'Wetstock Management' },
  { id: 'fuel-pricing', title: 'Fuel Pricing' },
  { id: 'dispatch', title: 'Dispatch' },
  { id: 'fuel-p-and-l', title: 'Fuel P&L' },
  { id: 'site-onboarding', title: 'Sites' },
  { id: 'drivers', title: 'Drivers' },
  { id: 'fleet', title: 'Trucks & Trailers' },
] as const satisfies readonly { id: ModuleId; title: string }[];

export const DAILY_SHIFT_MODULE_ID = 'daily-shift';
