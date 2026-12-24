import type { ComponentType } from 'react';
import type { ConsolidatedShifts, ReviewedShift } from '@/features/shift/types';
import type { FuelDeliveryValues } from './supervisor-shift-step-two/types';
import type { FuelDipsValues } from './supervisor-shift-step-three/types';

export interface SupervisorShiftProps {
  // Leaves the flow, e.g. back to the home screen.
  onExit: () => void;
}

// Passed to every step so the shell's Next button can submit a step's form.
export interface SupervisorStepProps {
  formId: string;
  onNext: () => void;
}

export interface SupervisorStep {
  id: string;
  title: string;
  // Set when the step is a form; Next then submits that form.
  formId?: string;
  component: ComponentType<SupervisorStepProps>;
}

export interface UseStepper {
  stepIndex: number;
  isFirst: boolean;
  isLast: boolean;
  next: () => void;
  back: () => void;
  goTo: (index: number) => void;
}

export interface UseFinishSupervisorShift {
  finish: () => void;
  closing: boolean;
  // Every step the final check found something to fix in.
  problems: SupervisorStepProblem[];
  error: string | null;
}

export type SupervisorStepId = 'fuel-delivery' | 'fuel-dips';

export interface SupervisorStepProblem {
  id: SupervisorStepId;
  title: string;
}

// What each form holds as typed, unchecked until the day is finished.
export interface SupervisorDrafts {
  fuelDelivery: FuelDeliveryValues | null;
  fuelDips: FuelDipsValues | null;
}

export type SupervisorCheck =
  | {
      ok: true;
      // Null when the supervisor skipped the delivery.
      fuelDelivery: FuelDeliveryEntry | null;
      fuelDips: FuelDipsData;
    }
  | { ok: false; problems: SupervisorStepProblem[] };

export interface FuelDeliveryEntry {
  date: string; // YYYY-MM-DD
  bolNumber: string;
  // Litres in hundredths, so sums stay exact.
  regCentiLitres: number;
  premCentiLitres: number;
  dieselCentiLitres: number;
  totalCentiLitres: number;
}

export interface FuelDipEntry {
  product: string;
  // Litres in hundredths, so sums stay exact.
  tcVolumeCentiLitres: number;
  ullage90CentiLitres: number;
}

export interface FuelDipsData {
  date: string; // YYYY-MM-DD
  time: string; // HH:mm, 24-hour
  products: FuelDipEntry[];
}

export interface SupervisorShiftState {
  drafts: SupervisorDrafts;
  setDraft: <K extends keyof SupervisorDrafts>(
    key: K,
    values: SupervisorDrafts[K],
  ) => void;
  // Set once the final check has found something to fix, so each step shows what is wrong in it.
  showErrors: boolean;
  setShowErrors: (showErrors: boolean) => void;
  // The day's shifts that have tills, which finishing approves, and the submissions assigned to them.
  reviewedShifts: ReviewedShift[];
  setReviewedShifts: (shifts: ReviewedShift[]) => void;
  selectedShiftIds: string[];
  setSelectedShiftIds: (ids: string[]) => void;
  consolidated: ConsolidatedShifts | null;
  setConsolidated: (consolidated: ConsolidatedShifts | null) => void;
  // Null when the supervisor skipped the delivery.
  fuelDelivery: FuelDeliveryEntry | null;
  setFuelDelivery: (delivery: FuelDeliveryEntry | null) => void;
  fuelDips: FuelDipsData | null;
  setFuelDips: (dips: FuelDipsData) => void;
}
