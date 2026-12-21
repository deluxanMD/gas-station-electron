import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { ShiftCard } from '../shift-card';
import { TillReview } from '../till-review';
import type { ShiftReviewProps } from './types';

// Today's shifts as cards; the one picked shows its tills and their accumulated values.
export function ShiftReview({
  formId,
  title,
  state,
}: ShiftReviewProps): JSX.Element {
  const { today, retry, slots, approvals, selected, select, review, error } =
    state;

  return (
    <form
      id={formId}
      onSubmit={state.handleSubmit}
      noValidate
      className="space-y-6"
    >
      <h2 className="text-base font-medium">{title}</h2>
      {today.status === 'loading' ? (
        <p className="text-muted-foreground">Loading today&apos;s shifts…</p>
      ) : null}
      {today.status === 'error' ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {today.message}
          </p>
          <Button type="button" variant="outline" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {today.status === 'ready' && slots.length === 0 ? (
        <p className="text-muted-foreground">No cashier shifts today yet.</p>
      ) : null}
      {slots.length > 0 ? (
        <div
          role="radiogroup"
          aria-label="Shifts of the day"
          className="flex flex-wrap gap-4"
        >
          {slots.map((slot) => (
            <ShiftCard
              key={slot.key}
              slot={slot}
              approvals={approvals}
              selected={selected?.key === slot.key}
              onSelect={select}
            />
          ))}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {selected && review.status === 'loading' ? (
        <p className="text-muted-foreground">Loading till values…</p>
      ) : null}
      {selected && review.status === 'error' ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {review.message}
          </p>
          <Button type="button" variant="outline" onClick={review.retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {selected && review.consolidated ? (
        <TillReview
          key={selected.key}
          shifts={selected.shifts}
          consolidated={review.consolidated}
        />
      ) : null}
    </form>
  );
}
