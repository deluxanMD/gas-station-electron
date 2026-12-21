import { useEffect, useState } from 'react';
import { useCan } from '@/features/auth/hooks';
import { registerThisTill } from '@/features/roster/api';
import type { DeviceKind } from '@/lib/ipc';
import type { DeviceSetupState, UseDeviceKind, UseDeviceSetup } from './types';

// What this computer is, as the desktop app keeps it. Outside the desktop app there is no such thing.
export function useDeviceKind(): UseDeviceKind {
  const [kind, setKind] = useState<DeviceKind | null | undefined>(undefined);
  const [tillNumber, setTill] = useState<number | null>(null);

  useEffect(() => {
    const device = window.api?.device;
    if (!device) return;
    let cancelled = false;
    void Promise.all([device.getKind(), device.getTill()])
      .then(([nextKind, nextTill]) => {
        if (cancelled) return;
        setKind(nextKind);
        setTill(nextTill);
      })
      .catch(() => {
        if (!cancelled) setKind(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { kind, tillNumber };
}

const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

// Only a manager or supervisor in the desktop app is asked, and only while the computer has not been set up.
function setupState(
  mayAsk: boolean,
  kind: DeviceKind | null | undefined,
): DeviceSetupState {
  if (!mayAsk) return { status: 'settled' };
  if (kind === undefined) return { status: 'loading' };
  return { status: kind === null ? 'needed' : 'settled' };
}

export function useDeviceSetup(): UseDeviceSetup {
  const canSetUp = useCan('shift-roster', 'view');
  const { kind } = useDeviceKind();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (
    action: () => Promise<unknown>,
    fallback: string,
  ): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      setDone(true);
    } catch (error_) {
      setError(messageOf(error_, fallback));
    } finally {
      setBusy(false);
    }
  };

  const state = setupState(window.api !== undefined && canSetUp && !done, kind);

  return {
    state,
    setUpAsTill: () =>
      void run(registerThisTill, 'Unable to set up this computer as a till.'),
    setUpAsOffice: () =>
      void run(
        () => window.api.device.markNotATill(),
        'Unable to save this setting.',
      ),
    busy,
    error,
  };
}
