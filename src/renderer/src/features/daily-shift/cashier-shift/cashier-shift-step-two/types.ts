import type { BaseSyntheticEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type { fuelSchema } from './schema';
import type { StepProblem } from '@/features/daily-shift/cashier-shift/validate';

// Numbers stay as the text the user typed; they become fixed-point on submit.
export type FuelValues = z.infer<typeof fuelSchema>;

export interface FuelEntryProps {
  formId: string;
  onNext: () => void;
  onGoTo?: (stepId: string) => void;
}

export interface UseFuelEntryFormOptions {
  onNext: () => void;
}

export interface UseFuelEntryFormReturn {
  form: UseFormReturn<FuelValues>;
  handleSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  problems: StepProblem[];
  saveError: string | null;
}

export type FuelRequestGrade =
  'biodiesel' | 'reg87' | 'extra89' | 'supr91' | 'plus93';
