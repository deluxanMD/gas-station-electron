import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { calculateDay } from './calculate';
import { DipDayTable } from './dip-day-table';
import { useDipVariance } from './hooks';
import type { DipVarianceReportProps } from './types';

// Opening stock, deliveries and sales against the tank dip, for the shift's day and the two before it; shown inside the
// Greenbook Variance Report step of the supervisor's and the manager's flows.
export function DipVarianceReport({
  businessDate,
  pending,
}: DipVarianceReportProps): JSX.Element {
  const { days, state, retry } = useDipVariance(businessDate);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Opening stock, deliveries and sales against the tank dip, for the shift
        day and the two days before it.
      </p>
      {state.status === 'loading' ? (
        <p className="text-sm text-muted-foreground">Loading the report…</p>
      ) : null}
      {state.status === 'error' ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
          <Button type="button" variant="outline" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {state.status === 'ready'
        ? days.map((day) => (
            <DipDayTable
              key={day.date}
              day={day}
              figures={calculateDay(
                state.days.find((d) => d.businessDate === day.date),
                state.days.find((d) => d.businessDate === day.previousDate),
                day.isSelected ? pending : undefined,
              )}
              missingFuel={
                state.days.find((d) => d.businessDate === day.date)
                  ?.missingFuel ?? []
              }
            />
          ))
        : null}
    </div>
  );
}
