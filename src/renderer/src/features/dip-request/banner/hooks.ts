import { useEffect, useState } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { fetchDipRequest, sendSpotDip } from '@/features/dip-request/api';
import type { DipRequest, SpotDipValues } from '@/features/dip-request/types';
import { isValidAmount } from '@/lib/money';
import { EMPTY_SPOT_DIP, POLL_MS } from './constants';

export function useDipRequest(): {
  request: DipRequest | null;
  values: SpotDipValues;
  setValue: (name: keyof SpotDipValues, value: string) => void;
  submit: () => Promise<void>;
  busy: boolean;
  error: string | null;
} {
  const userId = useAuthStore((s) => s.dbUserId);
  const [request, setRequest] = useState<DipRequest | null>(null);
  const [values, setValues] = useState<SpotDipValues>(EMPTY_SPOT_DIP);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = (): void => {
      // With no server there is nothing to show; the next check tries again.
      void fetchDipRequest()
        .then((found) => {
          if (!cancelled) setRequest(found);
        })
        .catch(() => {});
    };
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const submit = async (): Promise<void> => {
    if (!request || userId === null) return;
    if (!Object.values(values).every((v) => isValidAmount(v.trim()))) {
      setError('Enter a number in every box, such as 1250.50.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendSpotDip(userId, request.siteId, values);
      setRequest(null);
      setValues(EMPTY_SPOT_DIP);
    } catch (error_) {
      setError(
        error_ instanceof Error ? error_.message : 'Unable to send the dip.',
      );
    } finally {
      setBusy(false);
    }
  };

  return {
    request,
    values,
    setValue: (name, value) => setValues((v) => ({ ...v, [name]: value })),
    submit,
    busy,
    error,
  };
}
