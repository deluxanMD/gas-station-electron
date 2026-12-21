import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { fetchLatestLottoDayEnd } from './api';
import { calculateReports, ZERO_INPUTS } from './calculate';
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

  // Coming back to the step keeps the figures it was loaded with; otherwise they are loaded. Without them the day
  // cannot be posted (the final check says so) rather than posting a wrong Net.
  const hasSaved = savedPreviousDay !== null;
  const [previousDayStatus, setPreviousDayStatus] = useState<PreviousDayStatus>(
    savedPreviousDay
      ? { status: 'ready', amounts: savedPreviousDay }
      : { status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (hasSaved) return;
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const latest = await fetchLatestLottoDayEnd();
        if (cancelled) return;
        const amounts = latest ? latest.amounts : ZERO_INPUTS;
        setPreviousDayStatus({ status: 'ready', amounts });
        setLottoPreviousDay(amounts);
      } catch (error) {
        if (cancelled) return;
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
  }, [attempt, hasSaved, setLottoPreviousDay]);

  const retryPreviousDay = (): void => {
    setPreviousDayStatus({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  const rows = useWatch({ control: form.control, name: 'rows' });
  const { calculated, previousDay, net } = calculateReports(
    rows,
    previousDayStatus.status === 'ready'
      ? previousDayStatus.amounts
      : ZERO_INPUTS,
  );

  // Nothing is checked here: the slips are checked when the day is posted.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return {
    form,
    handleSubmit,
    calculated,
    previousDay,
    net,
    previousDayStatus,
    retryPreviousDay,
  };
}
