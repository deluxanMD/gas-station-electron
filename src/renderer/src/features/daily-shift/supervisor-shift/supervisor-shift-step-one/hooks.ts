import { useEffect, useState, type FormEvent } from 'react';
import { UserRole } from '@/features/auth/constants';
import {
  fetchConsolidatedShifts,
  fetchShiftApprovals,
  fetchShiftsToday,
} from '@/features/shift/api';
import type { ReviewShift } from '@/features/shift/types';
import type {
  Approvals,
  AutoReview,
  ShiftSlot,
  TodayShifts,
  UseAutoReviewOptions,
  UseShiftReviewOptions,
  UseShiftReviewReturn,
  UseTodayShiftsReturn,
} from './types';

export function isSameSelection(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

// Loads today's cashier shifts; `retry` reloads after a failure.
export function useTodayShifts(): UseTodayShiftsReturn {
  const [today, setToday] = useState<TodayShifts>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const shifts = await fetchShiftsToday(UserRole.Cashier);
        if (!cancelled) setToday({ status: 'ready', shifts });
      } catch (error) {
        if (cancelled) return;
        setToday({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load the shifts.',
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = (): void => {
    setToday({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  return { today, retry };
}

// Reviews every given shift (each is a till) as soon as the list is known, and keeps the result in the store.
export function useAutoReview({
  shifts,
  reviewedIds,
  stored,
  save,
}: UseAutoReviewOptions): AutoReview {
  const [failure, setFailure] = useState<{
    signature: string;
    message: string;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const allIds = shifts.map((s) => s.key);
  const signature = allIds.join(',');
  const consolidated =
    stored && isSameSelection(allIds, reviewedIds) ? stored : null;

  useEffect(() => {
    if (signature === '' || (consolidated && attempt === 0)) return;
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const result = await fetchConsolidatedShifts(shifts);
        if (!cancelled) save(signature.split(','), result);
      } catch (error) {
        if (cancelled) return;
        setFailure({
          signature,
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load the consolidated values.',
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // `signature` and `attempt` stand for the shifts, which may be a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, attempt]);

  const retry = (): void => {
    setFailure(null);
    setAttempt((n) => n + 1);
  };

  let status: AutoReview['status'] = 'idle';
  if (signature !== '') {
    if (consolidated) status = 'ready';
    else status = failure?.signature === signature ? 'error' : 'loading';
  }
  return {
    status,
    message: failure?.message ?? '',
    consolidated,
    retry,
  };
}

export const slotKey = (businessDate: string, slotNumber: number): string =>
  `${businessDate}|${slotNumber}`;

// The day's shifts, one per slot (the tills that worked it together). Shifts made before slots existed have none to
// belong to and are left out.
export function groupBySlot(shifts: ReviewShift[]): ShiftSlot[] {
  const slots = new Map<string, ShiftSlot>();
  for (const shift of shifts) {
    if (shift.businessDate === null || shift.slotNumber === null) continue;
    const key = slotKey(shift.businessDate, shift.slotNumber);
    const slot = slots.get(key) ?? {
      key,
      businessDate: shift.businessDate,
      slotNumber: shift.slotNumber,
      shifts: [],
    };
    slot.shifts.push(shift);
    slots.set(key, slot);
  }
  return [...slots.values()].sort(
    (a, b) =>
      a.businessDate.localeCompare(b.businessDate) ||
      a.slotNumber - b.slotNumber,
  );
}

// Which of the slots are approved. A status that cannot be read does not stop the review.
export function useShiftApprovals(slots: ShiftSlot[]): Approvals {
  const dates = slots.map((s) => s.businessDate).sort();
  const from = dates[0];
  const to = dates.at(-1);
  const [loaded, setLoaded] = useState<{
    range: string;
    approvals: Approvals;
  } | null>(null);
  const range = `${from}..${to}`;

  useEffect(() => {
    if (from === undefined || to === undefined) return;
    let cancelled = false;
    const load = async (): Promise<void> => {
      let approvals: Approvals;
      try {
        const list = await fetchShiftApprovals(from, to);
        approvals = {
          status: 'ready',
          byKey: new Map(
            list.map((a) => [slotKey(a.businessDate, a.slotNumber), a]),
          ),
        };
      } catch {
        approvals = { status: 'unavailable' };
      }
      if (!cancelled) setLoaded({ range, approvals });
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [from, to, range]);

  return loaded?.range === range ? loaded.approvals : { status: 'loading' };
}

// The supervisor's and manager's first step: today's shifts as cards, one picked at a time, its tills reviewed.
export function useShiftReview({
  onNext,
  selectedSlot,
  reviewedIds,
  stored,
  onSelect,
  save,
}: UseShiftReviewOptions): UseShiftReviewReturn {
  const { today, retry } = useTodayShifts();
  const [error, setError] = useState<string | null>(null);
  const slots = groupBySlot(today.status === 'ready' ? today.shifts : []);
  const approvals = useShiftApprovals(slots);
  const selected =
    selectedSlot === null
      ? null
      : (slots.find(
          (s) =>
            s.businessDate === selectedSlot.businessDate &&
            s.slotNumber === selectedSlot.slotNumber,
        ) ?? null);
  const review = useAutoReview({
    shifts: selected?.shifts ?? [],
    reviewedIds,
    stored,
    save,
  });

  const select = (slot: ShiftSlot): void => {
    if (selected?.key === slot.key) return;
    setError(null);
    onSelect(
      { businessDate: slot.businessDate, slotNumber: slot.slotNumber },
      slot.shifts.map((s) => s.key),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!selected) {
      setError('Select a shift to review before Next.');
      return;
    }
    onNext();
  };

  return {
    today,
    retry,
    slots,
    approvals,
    selected,
    select,
    review,
    error,
    handleSubmit,
  };
}
