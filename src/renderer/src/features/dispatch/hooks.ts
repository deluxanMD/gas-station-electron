import { useCallback, useEffect, useState } from 'react';
import type { LoadState, UseAction, UseLoad } from './types';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong.';

// `load` must be stable (a module function or memoized): a new one loads again.
export function useLoad<T>(load: () => Promise<T>): UseLoad<T> {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setState({ status: 'error', message: messageOf(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  // What is shown stays until the new answer arrives, so a saved change does not blank the screen.
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, reload };
}

export function useAction(): UseAction {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (error_) {
      setError(messageOf(error_));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, run };
}
