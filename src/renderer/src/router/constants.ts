import type { ModuleId } from '@/features/auth/types';

export const ROUTES = {
  home: '/',
  login: '/login',
  dailyShift: '/daily-shift',
  syncIssues: '/sync-issues',
  configuration: '/configuration',
  dispatch: '/dispatch',
  sites: '/sites',
  fleet: '/fleet',
  drivers: '/drivers',
} as const;

// Modules without a path are not built yet, so their cards stay inert.
export const MODULE_PATHS: Partial<Record<ModuleId, string>> = {
  'daily-shift': ROUTES.dailyShift,
  configuration: ROUTES.configuration,
  dispatch: ROUTES.dispatch,
  'site-onboarding': ROUTES.sites,
  fleet: ROUTES.fleet,
  drivers: ROUTES.drivers,
};
