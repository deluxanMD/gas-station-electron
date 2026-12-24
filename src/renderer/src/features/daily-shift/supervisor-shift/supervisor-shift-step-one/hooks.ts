import { useEffect, useState, type FormEvent } from 'react';
import { localDateString } from '@/lib/date';
import { UserRole } from '@/features/auth/constants';
import {
  assignShiftTill,
  fetchConsolidatedShifts,
  fetchShiftApprovals,
  fetchShiftsToday,
  fetchTills,
} from '@/features/shift/api';
import type { ReviewShift } from '@/features/shift/types';
import type {
  Approvals,
  AutoReview,
  SubmittedShift,
  Tills,
  TodayShifts,
  UseAssignTillsReturn,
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

  const reload = (): void => setAttempt((n) => n + 1);

  const retry = (): void => {
    setToday({ status: 'loading' });
    reload();
  };

  return { today, retry, reload };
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

// The business day on screen: the latest one with a submission, else today.
export function businessDayOf(
  shifts: ReviewShift[],
  today: string = localDateString(new Date()),
): string {
  const dates = shifts
    .flatMap((s) =>
      s.endTime === null || s.businessDate === null ? [] : [s.businessDate],
    )
    .sort((a, b) => a.localeCompare(b));
  return dates.at(-1) ?? today;
}

// Each shift a cashier has submitted on that day is a shift of its own, in the order submitted.
export function submittedShifts(
  shifts: ReviewShift[],
  businessDate: string,
): SubmittedShift[] {
  return shifts
    .filter((s) => s.endTime !== null && s.businessDate === businessDate)
    .sort((a, b) => (a.endTime as string).localeCompare(b.endTime as string))
    .map((shift, i) => ({ number: i + 1, shift }));
}

// Loads the shop's tills.
export function useTills(): Tills {
  const [tills, setTills] = useState<Tills>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      let next: Tills;
      try {
        next = { status: 'ready', numbers: await fetchTills() };
      } catch (error) {
        next = {
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load the tills.',
        };
      }
      if (!cancelled) setTills(next);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return tills;
}

export function useAssignTills(onAssigned: () => void): UseAssignTillsReturn {
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const assign = (shift: ReviewShift, tillNumber: number | null): void => {
    const { id } = shift;
    if (assigning || id === null) return;
    setAssigning(true);
    setAssignError(null);
    const save = async (): Promise<void> => {
      try {
        await assignShiftTill(id, tillNumber);
        onAssigned();
      } catch (error) {
        setAssignError(
          error instanceof Error ? error.message : 'Unable to assign the till.',
        );
      } finally {
        setAssigning(false);
      }
    };
    void save();
  };

  return { assign, assigning, assignError };
}

// Which of the day's shifts are approved. A status that cannot be read does not stop the review.
export function useShiftApprovals(businessDate: string): Approvals {
  const [loaded, setLoaded] = useState<{
    date: string;
    approvals: Approvals;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      let approvals: Approvals;
      try {
        const list = await fetchShiftApprovals(businessDate, businessDate);
        approvals = {
          status: 'ready',
          byShiftId: new Map(list.map((a) => [a.shiftId, a])),
        };
      } catch {
        approvals = { status: 'unavailable' };
      }
      if (!cancelled) setLoaded({ date: businessDate, approvals });
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [businessDate]);

  return loaded?.date === businessDate
    ? loaded.approvals
    : { status: 'loading' };
}

// The supervisor's and manager's first step: every submitted shift is given a till, and all of them are reviewed
// together.
export function useShiftReview({
  onNext,
  reviewedIds,
  stored,
  onReviewed,
  save,
}: UseShiftReviewOptions): UseShiftReviewReturn {
  const { today, retry, reload } = useTodayShifts();
  const [error, setError] = useState<string | null>(null);
  const ready = today.status === 'ready';
  const shifts = today.status === 'ready' ? today.shifts : [];
  const businessDate = businessDayOf(shifts);
  const cards = submittedShifts(shifts, businessDate);
  const assignment = useAssignTills(() => {
    setError(null);
    reload();
  });
  const tills = useTills();
  const approvals = useShiftApprovals(businessDate);
  const assignedCards = cards.filter(
    ({ shift }) => shift.assignedTill !== null,
  );
  const reviewed = assignedCards.flatMap(({ number, shift }) =>
    shift.id === null ? [] : [{ shiftId: shift.id, businessDate, number }],
  );
  const signature = reviewed.map((r) => `${r.shiftId}:${r.number}`).join(',');
  // The table is independent of the assigning: it covers every submitted shift.
  const review = useAutoReview({
    shifts: cards.map((card) => card.shift),
    reviewedIds,
    stored,
    save,
  });

  useEffect(() => {
    if (!ready) return;
    onReviewed(reviewed);
    // `signature` stands for the shifts, which are a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // A shift still waiting to be sent cannot be given a till yet, so it does not hold up the others.
    const missing = cards.some(
      ({ shift }) => shift.id !== null && shift.assignedTill === null,
    );
    if (assignedCards.length === 0 || missing) {
      setError('Assign a till to every shift before Next.');
      return;
    }
    onNext();
  };

  return {
    today,
    retry,
    reload,
    ...assignment,
    businessDate,
    cards,
    tills,
    approvals,
    review,
    error,
    handleSubmit,
  };
}
