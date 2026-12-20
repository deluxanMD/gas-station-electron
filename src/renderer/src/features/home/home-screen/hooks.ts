import { useAuthStore } from '@/features/auth/auth-store';
import { useCan } from '@/features/auth/hooks';
import { hasPermission } from '@/features/auth/permissions';
import type { ModuleId } from '@/features/auth/types';
import {
  loadCurrentShift,
  useStartShift,
  useTakenTills,
} from '@/features/shift/hooks';
import { useShiftStore } from '@/features/shift/shift-store';
import { DAILY_SHIFT_MODULE_ID, MODULES } from './constants';
import type { UseModuleSelection, UseShiftHeader } from './types';

// Only the modules the signed-in role may view.
export function useVisibleModules(): (typeof MODULES)[number][] {
  const role = useAuthStore((s) => s.user?.userRole ?? null);
  return MODULES.filter(({ id }) => hasPermission(role, id, 'view'));
}

export function useShiftHeader(): UseShiftHeader {
  const current = useShiftStore((s) => s.current);
  const dbUserId = useAuthStore((s) => s.dbUserId);
  const startShift = useStartShift();
  // Only worth asking while the cashier is choosing a till.
  const taken = useTakenTills(current.status === 'none');

  const retry = (): void => {
    if (dbUserId !== null) void loadCurrentShift(dbUserId);
  };

  return { ...startShift, current, taken, retry };
}

// For shift-tracked roles Daily Shift ends the shift, so it needs an open one.
// Other roles open it directly. All roles open it with no confirmation step.
export function useModuleSelection(
  onSelectModule: (id: ModuleId) => void,
): UseModuleSelection {
  const hasOpenShift = useShiftStore((s) => s.current.status === 'open');
  const tracksShift = useCan('daily-shift', 'trackShift');

  const isLocked = (id: ModuleId): boolean =>
    tracksShift && id === DAILY_SHIFT_MODULE_ID && !hasOpenShift;

  const select = (id: ModuleId): void => {
    if (isLocked(id)) return;
    onSelectModule(id);
  };

  return { select, isLocked };
}
