import type { DeviceKind } from '@/lib/ipc';

export type DeviceSetupState =
  // Nothing to ask: already set up, not allowed to, or running outside the desktop app.
  | { status: 'settled' }
  | { status: 'loading' }
  // A manager or supervisor has to say what this computer is.
  | { status: 'needed' };

export interface UseDeviceSetup {
  state: DeviceSetupState;
  // Gives this computer the next free till number.
  setUpAsTill: () => void;
  setUpAsOffice: () => void;
  busy: boolean;
  error: string | null;
}

export interface UseDeviceKind {
  // Undefined while it is being read.
  kind: DeviceKind | null | undefined;
  tillNumber: number | null;
}
