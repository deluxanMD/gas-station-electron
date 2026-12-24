import type { JSX } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  formatLitres,
  formatPercent,
} from '@/features/daily-shift/dip-variance-report/format';
import { cn } from '@/lib/utils';
import { DIP_COLUMNS, DIP_PRODUCTS, TANK_ONLY_COLUMNS } from './constants';
import type { DipDayTableProps } from './types';

export function DipDayTable({
  day,
  figures,
  missingFuel,
}: DipDayTableProps): JSX.Element {
  const headingId = `dip-day-${day.date}`;

  return (
    <Card
      role="region"
      aria-labelledby={headingId}
      className={cn(day.isSelected && 'ring-2 ring-primary/40')}
    >
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id={headingId} className="text-xl font-semibold">
            {day.label}
          </h2>
          <p className="text-sm text-muted-foreground">{day.displayDate}</p>
          {day.isSelected ? (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
              Selected shift day
            </span>
          ) : null}
        </div>
        {missingFuel.length > 0 ? (
          <div
            role="alert"
            data-testid={`dip-${day.date}-missing-fuel`}
            className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm"
          >
            <p className="font-medium">
              {`Dispensed volume is incomplete: ${missingFuel.length} ${missingFuel.length === 1 ? 'shift has' : 'shifts have'} not submitted fuel.`}
            </p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {missingFuel.map((shift) => (
                <li
                  key={`${shift.slotNumber}-${shift.tillNumber}-${shift.cashier}`}
                >
                  Till {shift.tillNumber} ({shift.cashier}
                  {shift.open ? ', still open' : ''})
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              {DIP_COLUMNS.map((column) => (
                <TableHead
                  key={column.id}
                  className={cn(
                    'text-right',
                    column.kind === 'calculated' && 'bg-muted/60',
                  )}
                >
                  {column.label}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {column.unit}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {DIP_PRODUCTS.map((product) => (
              <TableRow key={product.id}>
                <TableHead scope="row">{product.label}</TableHead>
                {DIP_COLUMNS.map((column) => {
                  if (
                    !product.hasTank &&
                    TANK_ONLY_COLUMNS.includes(column.id)
                  ) {
                    return (
                      <TableCell
                        key={column.id}
                        aria-label="Not applicable"
                        className="bg-muted text-center text-muted-foreground"
                      >
                        –
                      </TableCell>
                    );
                  }
                  const value = figures[product.id][column.id];
                  return (
                    <TableCell
                      key={column.id}
                      data-testid={`dip-${day.date}-${product.id}-${column.id}`}
                      className={cn(
                        'text-right tabular-nums',
                        column.kind === 'calculated' && 'bg-muted/60',
                      )}
                    >
                      {column.id === 'variancePct'
                        ? formatPercent(value)
                        : formatLitres(value)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
