import type { FormEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type { scratchTicketsSchema } from './schema';

// Counts stay as the text the manager typed; they become numbers on submit.
export type ScratchTicketsValues = z.infer<typeof scratchTicketsSchema>;

export interface InstantScratchTicketsProps {
  formId: string;
  onNext: () => void;
}

export interface UseScratchTicketsFormOptions {
  onNext: () => void;
}

// Calculated columns for one denomination.
export interface ScratchTicketCalculation {
  soldCount: number;
  amountCents: number;
}

export interface ScratchTicketsRequestLine {
  denomination: number;
  openCount: number;
  closeCount: number;
  activationsCount: number;
}

export interface ScratchTicketsRequest {
  userId: number;
  businessDate: string; // YYYY-MM-DD
  shiftNumber: number;
  lines: ScratchTicketsRequestLine[];
}

export interface ScratchTicketsReportLine extends ScratchTicketsRequestLine {
  soldCount: number;
  amountCents: number;
}

export interface ScratchTicketsReport {
  id: number;
  shiftNumber: number;
  businessDate: string;
  totalAmountCents: number;
  lines: ScratchTicketsReportLine[];
}

export interface LatestScratchTicketsResponse {
  data: ScratchTicketsReport | null;
}

export interface UseScratchTicketsFormReturn {
  form: UseFormReturn<ScratchTicketsValues>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  calculations: ScratchTicketCalculation[];
  totalAmountCents: number;
  // The ticket prices the manager chose to show; the other rows are left out of the screen and the total.
  visibleBills: readonly number[];
}
