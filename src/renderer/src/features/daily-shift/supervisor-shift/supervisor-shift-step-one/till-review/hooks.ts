import { useEffect, useState } from 'react';
import { fetchConsolidatedShifts } from '@/features/shift/api';
import type { ReviewShift } from '@/features/shift/types';
import type { TillGroup, TillValues } from './types';

// Puts the shifts entered on one till together, in order of till number.
export function groupByTill(shifts: ReviewShift[]): TillGroup[] {
  const groups = new Map<string, TillGroup>();
  for (const shift of shifts) {
    const key =
      shift.tillNumber === null
        ? `shift-${shift.key}`
        : `till-${shift.tillNumber}`;
    const group = groups.get(key) ?? {
      key,
      tillNumber: shift.tillNumber,
      shifts: [],
    };
    group.shifts.push(shift);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) =>
      (a.tillNumber ?? Number.MAX_SAFE_INTEGER) -
      (b.tillNumber ?? Number.MAX_SAFE_INTEGER),
  );
}

// One column for each of the shop's tills, whether or not a shift was entered on it.
export function tillColumns(
  shifts: ReviewShift[],
  tillNumbers: number[],
): TillGroup[] {
  const byNumber = new Map(
    groupByTill(shifts).map((group) => [group.tillNumber, group]),
  );
  const numbers = new Set([...tillNumbers, ...byNumber.keys()]);
  return [...numbers]
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b)
    .map(
      (n) => byNumber.get(n) ?? { key: `till-${n}`, tillNumber: n, shifts: [] },
    );
}

// Loads each till's own values (all its shifts summed), so one till can be shown apart from the rest.
export function useTillValues(tills: TillGroup[]): TillValues {
  const [loaded, setLoaded] = useState<{
    signature: string;
    values: TillValues;
  } | null>(null);
  const signature = tills
    .map((t) => `${t.key}:${t.shifts.map((s) => s.key).join('+')}`)
    .join(',');

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const results = await Promise.all(
          tills.map((till) => fetchConsolidatedShifts(till.shifts)),
        );
        if (cancelled) return;
        setLoaded({
          signature,
          values: {
            status: 'ready',
            byTill: new Map(tills.map((t, i) => [t.key, results[i]])),
          },
        });
      } catch (error) {
        if (cancelled) return;
        setLoaded({
          signature,
          values: {
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to load the till values.',
          },
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // `signature` stands for the tills, which are a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // Values of an earlier selection count as still loading.
  return loaded?.signature === signature
    ? loaded.values
    : { status: 'loading' };
}
