import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import { ShiftCard } from '../shift-card';
import { TillReview } from '../till-review';
import { DEFAULT_TILL_NUMBERS } from './constants';
import type { ShiftReviewProps } from './types';

// How much is still to be assigned.
function summaryOf(total: number, waiting: number): string {
  if (total === 0) return 'No submitted shifts today yet.';
  if (waiting === 0) return 'Every shift has a till.';
  return `${waiting} ${waiting === 1 ? 'shift has' : 'shifts have'} no till yet.`;
}

// The submitted shifts as cards, and below them the values of every till.
export function ShiftReview({
  formId,
  title,
  state,
}: ShiftReviewProps): JSX.Element {
  const { today, retry, cards, tills, approvals, review, error } = state;
  const { businessDate, assign, assigning, assignError } = state;

  return (
    <form
      id={formId}
      onSubmit={state.handleSubmit}
      noValidate
      className="space-y-6"
    >
      <div className="space-y-1">
        <h2 className="text-base font-medium">{title}</h2>
        {today.status === 'ready' ? (
          <p className="text-sm text-muted-foreground">
            Business day: {formatDate(businessDate)}
          </p>
        ) : null}
      </div>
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
      {tills.status === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          {tills.message}
        </p>
      ) : null}
      {cards.length > 0 ? (
        <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
          {cards.map((card) => (
            <ShiftCard
              key={card.shift.key}
              card={card}
              tills={tills}
              approvals={approvals}
              assigning={assigning}
              onAssign={assign}
            />
          ))}
        </div>
      ) : null}
      {today.status === 'ready' ? (
        <p className="text-sm text-muted-foreground">
          {summaryOf(
            cards.length,
            cards.filter(({ shift }) => shift.assignedTill === null).length,
          )}
        </p>
      ) : null}
      {assignError ? (
        <p role="alert" className="text-sm text-destructive">
          {assignError}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {review.status === 'loading' ? (
        <p className="text-muted-foreground">Loading till values…</p>
      ) : null}
      {review.status === 'error' ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {review.message}
          </p>
          <Button type="button" variant="outline" onClick={review.retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {today.status === 'ready' &&
      (review.status === 'ready' || review.status === 'idle') ? (
        <TillReview
          shifts={cards.map((card) => card.shift)}
          tillNumbers={
            tills.status === 'ready' ? tills.numbers : DEFAULT_TILL_NUMBERS
          }
          consolidated={review.status === 'ready' ? review.consolidated : null}
        />
      ) : null}
    </form>
  );
}
