import type { JSX } from 'react';
import { DipVarianceReport } from '@/features/daily-shift/dip-variance-report';
import { useSupervisorShiftStore } from '@/features/daily-shift/supervisor-shift/supervisor-shift-store';
import { pendingFromDrafts } from './pending';

export function GreenbookReport(): JSX.Element {
  const selectedSlot = useSupervisorShiftStore((s) => s.selectedSlot);
  const drafts = useSupervisorShiftStore((s) => s.drafts);

  if (!selectedSlot) {
    return (
      <p className="text-muted-foreground">
        Select a shift to review in the first step to see its variance report.
      </p>
    );
  }
  return (
    <DipVarianceReport
      businessDate={selectedSlot.businessDate}
      pending={pendingFromDrafts(drafts)}
    />
  );
}
