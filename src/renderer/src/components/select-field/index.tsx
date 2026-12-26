import { useId, type JSX } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { SelectFieldProps } from './types';

export function SelectField({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'Choose…',
  className,
  ...props
}: SelectFieldProps): JSX.Element {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="h-9 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
