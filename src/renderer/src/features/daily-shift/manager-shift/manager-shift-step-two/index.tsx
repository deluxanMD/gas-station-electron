import type { JSX } from 'react';
import { DipVarianceReport } from '@/features/daily-shift/dip-variance-report';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';

export function GreenbookVariance(): JSX.Element {
  const selectedSlot = useManagerShiftStore((s) => s.selectedSlot);

  if (!selectedSlot) {
    return (
      <p className="text-muted-foreground">
        Select a shift to review in the first step to see its variance report.
      </p>
    );
  }
  return <DipVarianceReport businessDate={selectedSlot.businessDate} />;
}
