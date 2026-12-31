import { UserRole } from '@/features/auth/constants';
import type {
  AccessTable,
  ModuleAction,
  ModuleId,
} from '@/features/auth/types';

export const ACCESS = {
  'cash-management': {
    view: [
      UserRole.Owner,
      UserRole.Manager,
      UserRole.Supervisor,
      UserRole.Cashier,
      UserRole.Accounting,
    ],
  },
  'daily-shift': {
    view: [
      UserRole.Owner,
      UserRole.Manager,
      UserRole.Supervisor,
      UserRole.Cashier,
    ],
    // Only cashiers have shifts: they start and stop one on a till.
    trackShift: [UserRole.Cashier],
  },
  // Saying which till a new computer is.
  'till-setup': {
    view: [UserRole.Manager, UserRole.Supervisor],
  },
  // Onboarding a site and its tanks.
  'site-onboarding': {
    view: [UserRole.Admin],
  },
  // The drivers dispatch plans with.
  drivers: {
    view: [UserRole.Admin],
  },
  // The trucks and trailers dispatch plans with.
  fleet: {
    view: [UserRole.Admin],
  },
  // Shop settings, such as which scratch ticket bills the manager's step shows.
  configuration: {
    view: [UserRole.Manager],
  },
  'wetstock-management': {
    view: [UserRole.Owner, UserRole.Manager, UserRole.Supervisor],
  },
  'fuel-pricing': {
    view: [UserRole.Owner, UserRole.Manager],
  },
  dispatch: {
    view: [UserRole.Owner, UserRole.Manager, UserRole.Dispatch],
  },
  // Entering a dip that dispatch has asked for, at this computer's site.
  'dip-request': {
    view: [UserRole.Manager, UserRole.Supervisor],
  },
  'fuel-p-and-l': {
    view: [UserRole.Owner, UserRole.Manager, UserRole.Accounting],
  },
} as const satisfies AccessTable;

// Deny by default: no role, or an action nobody was granted, means no access.
export function hasPermission<M extends ModuleId>(
  role: UserRole | null,
  module: M,
  action: ModuleAction<M>,
): boolean {
  if (!role) return false;
  const actions: Record<string, readonly UserRole[]> = ACCESS[module];
  return actions[action as string]?.includes(role) ?? false;
}
