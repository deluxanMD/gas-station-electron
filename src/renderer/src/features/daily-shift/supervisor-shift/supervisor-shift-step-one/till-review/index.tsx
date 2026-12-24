import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { formatCentsAsAmount } from '@/lib/money';
import { CONSOLIDATED_SECTIONS } from '../consolidated-values/constants';
import { tillColumns, useTillValues } from './hooks';
import type { TillReviewProps } from './types';

// Tills shown before "Add till" reveals more.
export const INITIAL_TILL_COUNT = 2;

const CELL = 'border-t border-border px-4 py-2 text-right tabular-nums';

export function TillReview({
  shifts,
  tillNumbers,
  consolidated,
}: TillReviewProps): JSX.Element {
  const tills = tillColumns(shifts, tillNumbers);
  const values = useTillValues(tills);
  const [visibleCount, setVisibleCount] = useState(INITIAL_TILL_COUNT);

  const visible = tills.slice(0, visibleCount);
  const canAddTill = tills.length > visibleCount;
  const incomplete = consolidated?.incompleteShiftIds.length ?? 0;

  if (values.status === 'loading') {
    return <p className="text-muted-foreground">Loading till values…</p>;
  }
  if (values.status === 'error') {
    return (
      <p role="alert" className="text-sm text-destructive">
        {values.message}
      </p>
    );
  }

  return (
    <section aria-label="Till review" className="space-y-4">
      <Button
        type="button"
        variant="outline"
        disabled={!canAddTill}
        onClick={() => setVisibleCount((n) => n + 1)}
      >
        Add till
      </Button>
      {incomplete > 0 ? (
        <p role="alert" className="text-sm text-warning-foreground">
          {incomplete} submitted shift(s) are missing credit totals, a daily
          summary, payouts or fuel and count as zero.
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-4 py-2 text-left font-medium">
                Item
              </th>
              {visible.map((till) => (
                <th
                  key={till.key}
                  scope="col"
                  className="px-4 py-2 text-right font-medium"
                >
                  Till {till.tillNumber}
                </th>
              ))}
              <th
                scope="col"
                className="bg-secondary px-4 py-2 text-right font-medium"
              >
                Total
                <span className="block text-xs font-normal text-muted-foreground">
                  {tills.length} {tills.length === 1 ? 'till' : 'tills'}
                </span>
              </th>
            </tr>
          </thead>
          {CONSOLIDATED_SECTIONS.map(({ title, rows }) => (
            <tbody key={title}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={visible.length + 2}
                  className="border-t border-border bg-muted/50 px-4 py-2 text-left font-medium"
                >
                  {title}
                </th>
              </tr>
              {rows.map(({ label, cents }) => (
                <tr key={label}>
                  <th
                    scope="row"
                    className="border-t border-border px-4 py-2 text-left font-normal"
                  >
                    {label}
                  </th>
                  {visible.map((till) => {
                    const own = values.byTill.get(till.key);
                    // A till with no shift yet has sold nothing.
                    const amount =
                      till.shifts.length === 0 ? 0 : own && cents(own);
                    return (
                      <td key={till.key} className={CELL}>
                        {amount === undefined
                          ? '—'
                          : formatCentsAsAmount(amount)}
                      </td>
                    );
                  })}
                  <td className={`${CELL} bg-secondary/50 font-medium`}>
                    {formatCentsAsAmount(
                      consolidated ? cents(consolidated) : 0,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}
