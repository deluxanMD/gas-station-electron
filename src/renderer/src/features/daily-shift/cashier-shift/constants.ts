import { CashClose } from '@/features/daily-shift/cashier-shift/cashier-shift-step-four';
import { DailySummary } from '@/features/daily-shift/cashier-shift/cashier-shift-step-three';
import { FuelEntry } from '@/features/daily-shift/cashier-shift/cashier-shift-step-two';
import { CreditTotals } from '@/features/daily-shift/cashier-shift/cashier-shift-step-one';
import type { ShiftStep } from './types';

export const CASHIER_STEPS: readonly ShiftStep[] = [
  {
    id: 'credit-totals',
    title: 'Credit Totals',
    formId: 'credit-totals-form',
    component: CreditTotals,
  },
  {
    id: 'fuel',
    title: 'Fuel',
    formId: 'fuel-form',
    component: FuelEntry,
  },
  {
    id: 'daily-summary',
    title: 'Daily Summary Report',
    formId: 'daily-summary-form',
    component: DailySummary,
  },
  {
    id: 'cash-close',
    title: 'Payouts and Cash on Hand',
    formId: 'cash-close-form',
    component: CashClose,
  },
];
