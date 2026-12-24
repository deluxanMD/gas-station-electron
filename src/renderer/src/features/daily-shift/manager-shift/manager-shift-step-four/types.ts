import type { FormEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type {
  LottoInputRow,
  LottoPreviousDay,
} from '@/features/daily-shift/manager-shift/types';
import type { lottoReportsSchema } from './schema';

// Amounts stay as the text the manager typed; they become cents on submit.
export type LottoReportsValues = z.infer<typeof lottoReportsSchema>;

export interface LottoReportsProps {
  formId: string;
  onNext: () => void;
}

export type LottoSubtotalRow =
  | 'netOnline'
  | 'netSports'
  | 'netGiftCard'
  | 'totalFreeTickets'
  | 'netTerminal';

export type LottoSectionRow =
  | { kind: 'input'; key: LottoInputRow; label: string; bold?: boolean }
  | { kind: 'subtotal'; key: LottoSubtotalRow; label: string };

export interface LottoSection {
  title: string;
  rows: readonly LottoSectionRow[];
}

// Cents for every row of one slip column, typed rows and subtotals alike.
export type LottoCalculated = Record<LottoInputRow | LottoSubtotalRow, number>;

export interface LottoSlipRequest {
  slipType: string;
  // YYYY-MM-DD, null when the slip was not entered.
  reportDate: string | null;
  // HH:mm, null when the slip was not entered.
  reportTime: string | null;
  amounts: Record<LottoInputRow, number>;
}

export interface LottoReportRequest {
  // The business day (YYYY-MM-DD) it belongs to; there is no shift.
  businessDate: string;
  userId: number;
  slips: LottoSlipRequest[];
}

export interface LatestLottoDayEndResponse {
  data: LottoPreviousDay | null;
}

// The previous day's figures come from the API and cannot be typed.
export type PreviousDayStatus =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; previousDay: LottoPreviousDay };

export interface UseLottoReportsFormOptions {
  onNext: () => void;
}

export interface LottoCalculation {
  // The days that get a full-day column, oldest first.
  dates: string[];
  days: Record<string, LottoCalculated>;
  previousDay: LottoCalculated;
  dayEnd: LottoCalculated;
  net: LottoCalculated;
}

export interface UseLottoReportsFormReturn {
  form: UseFormReturn<LottoReportsValues>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  calculation: LottoCalculation;
  // The last report's date and time, once loaded.
  lastReport: LottoPreviousDay | null;
  // Why the period cannot be worked out, shown under the date and time field.
  periodError: string | null;
  previousDayStatus: PreviousDayStatus;
  retryPreviousDay: () => void;
}
