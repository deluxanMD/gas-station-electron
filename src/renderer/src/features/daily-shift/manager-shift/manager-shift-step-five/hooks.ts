import { zodResolver } from '@hookform/resolvers/zod';
import type { FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import {
  buildLottoReports,
  NO_LAST_REPORT,
} from '@/features/daily-shift/manager-shift/manager-shift-step-four/calculate';
import { buildScratchTickets } from '@/features/daily-shift/manager-shift/manager-shift-step-three/calculate';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';
import { useScratchDenominationsStore } from '@/features/daily-shift/manager-shift/scratch-denominations-store';
import { useFormDraft } from '@/features/daily-shift/use-form-draft';
import { formatCentsAsAmount } from '@/lib/money';
import { EMPTY_LOTTO_RECONCILIATION } from './constants';
import { calculateFigures } from './figures';
import { lottoReconciliationSchema } from './schema';
import type {
  LottoReconciliationValues,
  UseLottoReconciliationFormOptions,
  UseLottoReconciliationFormReturn,
} from './types';

export function useLottoReconciliationForm({
  onNext,
}: UseLottoReconciliationFormOptions): UseLottoReconciliationFormReturn {
  const drafts = useManagerShiftStore((s) => s.drafts);
  const lottoPreviousDay = useManagerShiftStore((s) => s.lottoPreviousDay);
  const visibleBills = useScratchDenominationsStore((s) => s.visible);
  const setDraft = useManagerShiftStore((s) => s.setDraft);
  const showErrors = useManagerShiftStore((s) => s.showErrors);
  // The Bull-* figures start from what the cashier recorded; the manager can
  // correct them. Until shifts are stored this is the just-closed shift.
  const cashClose = useCashierShiftStore((s) => s.cashClose);

  const defaultValues: LottoReconciliationValues =
    drafts.lottoReconciliation ?? {
      ...EMPTY_LOTTO_RECONCILIATION,
      bullPayouts: formatCentsAsAmount(
        cashClose?.payouts
          .filter((payout) => payout.type === 'lotto-payout')
          .reduce((sum, payout) => sum + payout.amountCents, 0) ?? 0,
      ),
      bullLottoWinner: formatCentsAsAmount(cashClose?.lottoWinnerCents ?? 0),
    };

  const form = useForm<LottoReconciliationValues>({
    resolver: zodResolver(lottoReconciliationSchema),
    defaultValues,
  });

  useFormDraft(
    form,
    (values) => setDraft('lottoReconciliation', values),
    showErrors,
  );

  const [bullock, bullPayouts, bullLottoWinner, cashNet, attribution] =
    useWatch({
      control: form.control,
      name: [
        'bullock',
        'bullPayouts',
        'bullLottoWinner',
        'cashNet',
        'attribution',
      ],
    });

  // Worked out from what the earlier steps hold now, checked or not.
  const scratchTickets = drafts.scratchTickets
    ? buildScratchTickets(drafts.scratchTickets, visibleBills)
    : null;
  const lottoReports = drafts.lottoReports
    ? buildLottoReports(drafts.lottoReports, lottoPreviousDay ?? NO_LAST_REPORT)
    : null;
  const figures = calculateFigures(scratchTickets, lottoReports, {
    bullock,
    bullPayouts,
    bullLottoWinner,
    cashNet,
  });

  // Nothing is checked here: "Post and Close" checks the three steps together.
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onNext();
  };

  return {
    form,
    handleSubmit,
    figures,
    needsAttribution: figures.summaryTotal !== 0 && attribution === '',
  };
}
