import type { JSX } from 'react';
import { Loaded } from '@/features/dispatch/load-state';
import { usePlanOptions } from './hooks';
import { PlanForm } from './plan-form';
import type { PlanDeliveryProps } from './types';

export function PlanDelivery({ onPlanned }: PlanDeliveryProps): JSX.Element {
  const options = usePlanOptions();
  return (
    <Loaded load={options}>
      {(data) => <PlanForm options={data} onPlanned={onPlanned} />}
    </Loaded>
  );
}
