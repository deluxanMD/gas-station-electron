import type { ModuleId } from '@/features/auth/types';
import type {
  CurrentShift,
  TakenTills,
  UseStartShift,
} from '@/features/shift/types';

export interface HomeScreenProps {
  userId: string;
  onSignOut: () => void;
  onSelectModule: (id: ModuleId) => void;
}

export interface UseShiftHeader extends UseStartShift {
  current: CurrentShift;
  taken: TakenTills;
  retry: () => void;
}

export interface UseModuleSelection {
  select: (id: ModuleId) => void;
  // A locked module cannot be opened yet (Daily Shift needs an open shift).
  isLocked: (id: ModuleId) => boolean;
}
