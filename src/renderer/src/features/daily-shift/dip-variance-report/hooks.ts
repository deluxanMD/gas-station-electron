import { useEffect, useState } from 'react';
import { addDays, localDateString } from '@/lib/date';
import { fetchFuelVariance } from './api';
import { DAY_LABELS, DIP_DAY_COUNT } from './constants';
import type { DipDay, DipVarianceState, UseDipVariance } from './types';

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

// 'YYYY-MM-DD' as that day in the device's local time.
function parseLocalDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function labelFor(daysAgo: number): string {
  if (daysAgo < 0) return 'Later day';
  return daysAgo < DAY_LABELS.length
    ? DAY_LABELS[daysAgo]
    : `${daysAgo} days ago`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The shift day and the days before it, newest first, with the data loaded for them and the day before the oldest. */
export function useDipVariance(businessDate: string): UseDipVariance {
  const [state, setState] = useState<DipVarianceState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  const shiftDay = parseLocalDate(businessDate);
  const today = parseLocalDate(localDateString(new Date()));
  const days: DipDay[] = Array.from({ length: DIP_DAY_COUNT }, (_, index) => {
    const day = addDays(shiftDay, -index);
    return {
      date: localDateString(day),
      label: labelFor(Math.round((today.getTime() - day.getTime()) / DAY_MS)),
      displayDate: dateFormat.format(day),
      previousDate: localDateString(addDays(day, -1)),
      isSelected: index === 0,
    };
  });
  // One more day back: its dip is the opening stock of the oldest day shown.
  const from = localDateString(addDays(shiftDay, -DIP_DAY_COUNT));

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const loaded = await fetchFuelVariance(from, businessDate);
        if (!cancelled) setState({ status: 'ready', days: loaded });
      } catch (error) {
        if (cancelled) return;
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load the fuel figures.',
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [from, businessDate, attempt]);

  return {
    days,
    state,
    retry: () => {
      setState({ status: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}
