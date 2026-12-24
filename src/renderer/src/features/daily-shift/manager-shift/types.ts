import type { ComponentType } from 'react';
import type { ConsolidatedShifts, ReviewedShift } from '@/features/shift/types';
import type { LottoReconciliationValues } from './manager-shift-step-five/types';
import type { LottoReportsValues } from './manager-shift-step-four/types';
import type { ScratchTicketsValues } from './manager-shift-step-three/types';

export interface ManagerShiftProps {
  // Leaves the flow, e.g. back to the home screen.
  onExit: () => void;
}

// Passed to every step so the shell's Next button can submit a step's form.
export interface ManagerStepProps {
  formId: string;
  onNext: () => void;
}

export interface ManagerStep {
  id: string;
  title: string;
  // Set when the step is a form; Next then submits that form.
  formId?: string;
  // Label of the shell's button on the last step; defaults to "Finish".
  finishLabel?: string;
  component: ComponentType<ManagerStepProps>;
}

export interface ScratchTicketRow {
  denomination: number; // whole dollars
  openCount: number;
  closeCount: number;
  activationsCount: number;
  soldCount: number;
  amountCents: number;
}

export interface ScratchDenominationsState {
  // The ticket prices (whole dollars) the manager chose to show in the Instant Scratch Tickets step.
  visible: number[];
  setVisible: (visible: number[]) => void;
}

export interface ScratchTicketsData {
  shiftNumber: number;
  rows: ScratchTicketRow[];
  totalAmountCents: number;
}

export type LottoInputRow =
  | 'onlineNetSales'
  | 'onlineCashRedem'
  | 'sportsProline'
  | 'sportsPools'
  | 'sportsVoids'
  | 'sportsCashRedem'
  | 'instantCashRedem'
  | 'giftSales'
  | 'giftVoids'
  | 'giftCashOut'
  | 'decliningBalance'
  | 'declinedOffer'
  | 'netPromotion'
  | 'freeOnline'
  | 'freeInstant'
  | 'activations';

// The last saved report's day-end slip: where this report's period starts.
export interface LottoPreviousDay {
  amounts: Record<LottoInputRow, number>; // cents
  reportDate: string | null; // YYYY-MM-DD
  reportTime: string | null; // HH:mm
}

// A full day's report for a day that ended at a midnight inside the period.
export interface LottoFullDay {
  date: string; // YYYY-MM-DD
  amounts: Record<LottoInputRow, number>; // cents
}

export interface LottoReportsData {
  dayEndDate: string; // YYYY-MM-DD
  dayEndTime: string; // HH:mm
  dayEnd: Record<LottoInputRow, number>; // cents
  fullDays: LottoFullDay[];
  previousDay: LottoPreviousDay;
  // Terminal net: full days plus the day-end slip, less the last report's.
  netTerminalCents: number;
  // Net figures the reconciliation needs.
  netOnlineCents: number;
  cashRedemCents: number; // On-Line + Sports + Instant cash redemptions
  activationsCents: number;
}

export type LossAttribution = '' | 'employee' | 'previous-day' | 'next-day';

export interface LottoReconciliationData {
  bullockCents: number;
  bullPayoutsCents: number;
  bullLottoWinnerCents: number;
  lottoNetCents: number;
  redeemNetCents: number;
  activationsNetCents: number;
  cashNetCents: number;
  // '' means over/short is not attributed yet; due within 3 days.
  attribution: LossAttribution;
  totalCents: number;
}

export type ManagerStepId =
  'instant-scratch-tickets' | 'lotto-reports' | 'lotto-reconciliation';

export interface ManagerStepProblem {
  id: ManagerStepId;
  title: string;
  // Set when the step's own fields are fine but something else is missing.
  message?: string;
}

// What each form holds as typed, unchecked until the day is posted.
export interface ManagerDrafts {
  scratchTickets: ScratchTicketsValues | null;
  lottoReports: LottoReportsValues | null;
  lottoReconciliation: LottoReconciliationValues | null;
}

export type ManagerCheck =
  | {
      ok: true;
      scratchTickets: ScratchTicketsData;
      lottoReports: LottoReportsData;
      lottoReconciliation: LottoReconciliationData;
    }
  // Every step that needs fixing, in step order.
  | { ok: false; problems: ManagerStepProblem[] };

export interface ManagerShiftState {
  drafts: ManagerDrafts;
  setDraft: <K extends keyof ManagerDrafts>(
    key: K,
    values: ManagerDrafts[K],
  ) => void;
  // Set once the final check has found something to fix, so each step shows what is wrong in it.
  showErrors: boolean;
  setShowErrors: (showErrors: boolean) => void;
  // The last report's day-end slip, loaded by the Lotto Reports step; the reports are netted against it.
  lottoPreviousDay: LottoPreviousDay | null;
  setLottoPreviousDay: (previousDay: LottoPreviousDay) => void;
  // Clears everything once a shift is posted, so the next one starts fresh.
  reset: () => void;
  // The day's shifts that have tills, which finishing approves, and the submissions assigned to them.
  reviewedShifts: ReviewedShift[];
  setReviewedShifts: (shifts: ReviewedShift[]) => void;
  selectedShiftIds: string[];
  setSelectedShiftIds: (ids: string[]) => void;
  consolidated: ConsolidatedShifts | null;
  setConsolidated: (consolidated: ConsolidatedShifts | null) => void;
  scratchTickets: ScratchTicketsData | null;
  setScratchTickets: (data: ScratchTicketsData) => void;
  lottoReports: LottoReportsData | null;
  setLottoReports: (data: LottoReportsData) => void;
  lottoReconciliation: LottoReconciliationData | null;
  setLottoReconciliation: (data: LottoReconciliationData) => void;
}

export interface UseStepper {
  stepIndex: number;
  isFirst: boolean;
  isLast: boolean;
  next: () => void;
  back: () => void;
  goTo: (index: number) => void;
}
