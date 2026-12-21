import type { FormEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type { fuelDipsSchema } from './schema';

// Numbers stay as the text the user typed; they become fixed-point on submit.
export type FuelDipsValues = z.infer<typeof fuelDipsSchema>;

export interface FuelDipsProps {
  formId: string;
  onNext: () => void;
}

export interface UseFuelDipsFormOptions {
  onNext: () => void;
}

export interface UseFuelDipsFormReturn {
  form: UseFormReturn<FuelDipsValues>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

// Body of POST /fuel-dips. Volumes are litres, as the API stores.
export interface FuelDipsRequest {
  // The business day (YYYY-MM-DD) it belongs to; there is no shift.
  businessDate: string;
  userId: number;
  dipAt: string;
  regularTcVolume: number;
  regularUllage90: number;
  premiumTcVolume: number;
  premiumUllage90: number;
  dieselTcVolume: number;
  dieselUllage90: number;
}
