import type { ComponentProps } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<
  ComponentProps<'select'>,
  'onChange' | 'value'
> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  // Shown while nothing is chosen.
  placeholder?: string;
}
