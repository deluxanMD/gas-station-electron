import type { JSX } from 'react';
import { DipVarianceReport } from '@/features/daily-shift/dip-variance-report';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { pendingFromDrafts } from './pending';

export function GreenbookReport(): JSX.Element {
  const businessDate = useSupervisorShiftStore(
    (s) => s.reviewedShifts[0]?.businessDate,
  );
  const drafts = useSupervisorShiftStore((s) => s.drafts);

  if (!businessDate) {
    return (
      <p className="text-muted-foreground">
        Assign tills to a shift in the first step to see its variance report.
      </p>
    );
  }
  return (
    <DipVarianceReport
      businessDate={businessDate}
      pending={pendingFromDrafts(drafts)}
    />
  );
}
