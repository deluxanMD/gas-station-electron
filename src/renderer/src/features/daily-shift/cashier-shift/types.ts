import type { ComponentType } from 'react';

export interface CashierShiftProps {
  // Leaves the flow, e.g. back to the home screen.
  onExit: () => void;
}

// Passed to every step so the shell's Next button can submit a step's form.
export interface ShiftStepProps {
  formId: string;
  onNext: () => void;
}

export interface ShiftStep {
  id: string;
  title: string;
  // Set when the step is a form; Next then submits that form.
  formId?: string;
  component: ComponentType<ShiftStepProps>;
}

export interface UseStepper {
  stepIndex: number;
  isFirst: boolean;
  isLast: boolean;
  next: () => void;
  back: () => void;
}

// Money in integer cents.
export interface CreditTotalsCents {
  creditTerminalCents: number;
  creditHostCents: number;
  debitTerminalCents: number;
  fleetCents: number;
  svRedemptionCents: number;
}

export interface DailySummaryData {
  dayEndDate: string; // YYYY-MM-DD
  dayEndTime: string; // HH:mm, 24-hour
  shiftNumber: number;
  // Only set when the cashier changed the prepopulated shift number.
  shiftChangeReason: string;
  fuelSalesCents: number;
  itemSalesCents: number;
  gstCents: number;
  hstCents: number;
  // Can be negative.
  pennyRoundingCents: number;
  totalSalesCents: number;
}

export type PayoutType = 'lotto-payout' | 'vendor' | 'owner' | 'misc';

export interface PayoutEntry {
  description: string;
  type: PayoutType;
  amountCents: number;
}

export interface CashCloseData {
  totalPosCents: number;
  // Card sales differ from the step 1 Credit Totals; a Manager must be alerted.
  posMismatch: boolean;
  payouts: PayoutEntry[];
  lottoWinnerCents: number;
  giftCertificatesCents: number;
  redemptionsCents: number;
  safedropsCents: number;
  cashOnHandCents: number;
}

export interface FuelGradeEntry {
  grade: string;
  // Litres in hundredths, so sums stay exact.
  volumeCentiLitres: number;
  totalCents: number;
}

export interface FuelData {
  grades: FuelGradeEntry[];
  totalVolumeCentiLitres: number;
  totalSalesCents: number;
}

export interface CashierShiftState {
  creditTotals: CreditTotalsCents | null;
  setCreditTotals: (totals: CreditTotalsCents) => void;
  fuel: FuelData | null;
  setFuel: (fuel: FuelData) => void;
  dailySummary: DailySummaryData | null;
  setDailySummary: (summary: DailySummaryData) => void;
  cashClose: CashCloseData | null;
  setCashClose: (cashClose: CashCloseData) => void;
  // True while the shift is being saved; blocks a second click.
  saving: boolean;
  setSaving: (saving: boolean) => void;
  // Clears all four steps once the shift is saved.
  resetShift: () => void;
}

// Request bodies for the three tables written when the shift is saved.
// Amounts are in dollars, the unit the API stores.
export interface CreditTotalsPayload {
  shiftClientId: string;
  userId: number;
  creditTerminal: number;
  creditTotal: number;
  debitTerminal: number;
  fleet: number;
  svRedemption: number;
}

export interface DailySummaryPayload {
  shiftClientId: string;
  userId: number;
  endDate: string; // ISO 8601 with offset
  fuelSales: number;
  itemSales: number;
  gst: number;
  hst: number;
  pennyRounding: number;
  totalSales: number;
}

export interface PayoutsPayload {
  shiftClientId: string;
  userId: number;
  totalPos: number;
  lottoPayout: number;
  vendorPayout: number;
  ownerPayout: number;
  miscPayout: number;
  lottoWinner: number;
  giftCertificates: number;
  redemptions: number;
  safedrops: number;
  cashOnHand: number;
}

export interface FuelPayload {
  shiftClientId: string;
  userId: number;
  biodieselVolume: number;
  biodieselTotal: number;
  reg87Volume: number;
  reg87Total: number;
  extra89Volume: number;
  extra89Total: number;
  supr91Volume: number;
  supr91Total: number;
  plus93Volume: number;
  plus93Total: number;
  totalVolume: number;
  totalSales: number;
}

export interface CashierShiftSubmission {
  creditTotals: CreditTotalsPayload;
  fuel: FuelPayload;
  dailySummary: DailySummaryPayload;
  payouts: PayoutsPayload;
}
