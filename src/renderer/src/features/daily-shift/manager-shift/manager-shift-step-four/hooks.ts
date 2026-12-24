import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { fetchLatestLottoDayEnd } from './api';
import { calculateReports, NO_LAST_REPORT, periodProblem } from './calculate';
import { EMPTY_LOTTO_REPORTS } from './constants';
import { lottoReportsSchema } from './schema';
import type {
  LottoReportsValues,
  PreviousDayStatus,
  UseLottoReportsFormOptions,
  UseLottoReportsFormReturn,
} from './types';

export function useLottoReportsForm({
  onNext,
}: UseLottoReportsFormOptions): UseLottoReportsFormReturn {
  const setDraft = useManagerShiftStore((s) => s.setDraft);
  const showErrors = useManagerShiftStore((s) => s.showErrors);
  const savedPreviousDay = useManagerShiftStore((s) => s.lottoPreviousDay);
  const setLottoPreviousDay = useManagerShiftStore(
    (s) => s.setLottoPreviousDay,
  );

  const form = useForm<LottoReportsValues>({
    resolver: zodResolver(lottoReportsSchema),
    defaultValues:
      useManagerShiftStore.getState().drafts.lottoReports ??
      EMPTY_LOTTO_REPORTS,
  });

  useFormDraft(form, (values) => setDraft('lottoReports', values), showErrors);

  // The figures are read again each time the step opens, so a newer day-end slip is never hidden behind an older
  // copy kept in the draft. The kept copy is shown meanwhile and stays if the server cannot be reached. Without any
  // figures the day cannot be posted (the final check says so) rather than posting a wrong Net.
  const [previousDayStatus, setPreviousDayStatus] = useState<PreviousDayStatus>(
    savedPreviousDay
      ? { status: 'ready', previousDay: savedPreviousDay }
      : { status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const latest = await fetchLatestLottoDayEnd();
        if (cancelled) return;
        const previousDay = latest ?? NO_LAST_REPORT;
        setPreviousDayStatus({ status: 'ready', previousDay });
        setLottoPreviousDay(previousDay);
      } catch (error) {
        if (cancelled || useManagerShiftStore.getState().lottoPreviousDay) {
          return;
        }
        setPreviousDayStatus({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load the previous day figures.',
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [attempt, setLottoPreviousDay]);

  const retryPreviousDay = (): void => {
    setPreviousDayStatus({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  const [dayEndAt, rows] = useWatch({
    control: form.control,
    name: ['dayEndAt', 'rows'],
  });
  const lastReport =
    previousDayStatus.status === 'ready' ? previousDayStatus.previousDay : null;
  const calculation = calculateReports({ dayEndAt, rows }, lastReport);
  const periodError = periodProblem(lastReport, dayEndAt);

  // Nothing is checked here: the slips are checked when the day is posted.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return {
    form,
    handleSubmit,
    calculation,
    lastReport,
    periodError,
    previousDayStatus,
    retryPreviousDay,
  };
}
