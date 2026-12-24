import type { JSX } from 'react';
import { DipVarianceReport } from '@/features/daily-shift/dip-variance-report';
import { useManagerShiftStore } from '@/features/daily-shift/manager-shift/manager-shift-store';

export function GreenbookVariance(): JSX.Element {
  const businessDate = useManagerShiftStore(
    (s) => s.reviewedShifts[0]?.businessDate,
  );

  if (!businessDate) {
    return (
      <p className="text-muted-foreground">
        Assign tills to a shift in the first step to see its variance report.
      </p>
    );
  }
  return <DipVarianceReport businessDate={businessDate} />;
}
