import { useEffect, useState } from 'react';
import { fetchShiftsOn } from '@/features/roster/api';
import { TILL_BOARD_REFRESH_MS } from './constants';
import type { TillBoardState, UseTillBoard } from './types';

export function useTillBoard(date: string): UseTillBoard {
  const [loaded, setLoaded] = useState<TillBoardState & { date?: string }>({
    status: 'loading',
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = (): void => {
      fetchShiftsOn(date)
        .then((shifts) => {
          if (!cancelled) setLoaded({ status: 'ready', shifts, date });
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setLoaded({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to load the tills.',
            date,
          });
        });
    };
    load();
    const timer = setInterval(load, TILL_BOARD_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [date, attempt]);

  // Another day's shifts must not pass for the chosen day's while it loads.
  const state: TillBoardState =
    loaded.date === date ? loaded : { status: 'loading' };

  return {
    state,
    refresh: () => {
      setLoaded({ status: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}
