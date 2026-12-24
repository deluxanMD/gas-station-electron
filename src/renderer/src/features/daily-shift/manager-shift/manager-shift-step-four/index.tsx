import { Fragment, type JSX } from 'react';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCentsAsAmount } from '@/lib/money';
import { LOTTO_SECTIONS } from './constants';
import { useLottoReportsForm } from './hooks';
import type { LottoReportsProps } from './types';

const NUMBER_CELL = 'text-right tabular-nums';

export function LottoReports({
  formId,
  onNext,
}: LottoReportsProps): JSX.Element {
  const {
    form,
    handleSubmit,
    calculation,
    lastReport,
    periodError,
    previousDayStatus,
    retryPreviousDay,
  } = useLottoReportsForm({ onNext });
  const { dates, days, previousDay, dayEnd, net } = calculation;
  const dayEndAt = form.watch('dayEndAt');
  // Empty until entered.
  const [dayEndDate = '', dayEndTime = ''] = dayEndAt.split('T');
  // Label column, last report, one per full day, day end, Net.
  const columnCount = dates.length + 4;

  return (
    <Form {...form}>
      <form id={formId} onSubmit={handleSubmit} noValidate>
        {previousDayStatus.status === 'error' ? (
          <div className="mb-2 flex items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {previousDayStatus.message}
            </p>
            <Button type="button" variant="outline" onClick={retryPreviousDay}>
              Retry
            </Button>
          </div>
        ) : null}
        <FormField
          control={form.control}
          name="dayEndAt"
          render={({ field }) => (
            <FormItem className="mb-4 max-w-xs">
              <FormLabel>Last OLG Report Date &amp; Time</FormLabel>
              <FormControl>
                <Input type="datetime-local" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {periodError ? (
          <p role="alert" className="mb-2 text-sm text-destructive">
            {periodError}
          </p>
        ) : null}
        <p className="mb-2 text-center font-medium">From OLG Slips</p>
        <div className="rounded-md border border-border">
          <Table className="min-w-[40rem]">
            <TableHeader>
              <TableRow>
                <TableHead />
                <TableHead className="whitespace-normal">
                  Today Daily Sales (yesterday)
                </TableHead>
                {dates.map((date) => (
                  <TableHead key={date} className="min-w-36 whitespace-normal">
                    Daily Sales Report for Full Day
                  </TableHead>
                ))}
                <TableHead className="min-w-36 whitespace-normal">
                  Today Daily Sales (day of day end)
                </TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Date</TableCell>
                <TableCell
                  className={NUMBER_CELL}
                  data-testid="lotto-last-date"
                >
                  {lastReport?.reportDate ?? '—'}
                </TableCell>
                {dates.map((date) => (
                  <TableCell key={date} className={NUMBER_CELL}>
                    {date}
                  </TableCell>
                ))}
                <TableCell
                  className={NUMBER_CELL}
                  data-testid="lotto-day-end-date"
                >
                  {dayEndDate || '—'}
                </TableCell>
                <TableCell />
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Time of Report</TableCell>
                <TableCell className={NUMBER_CELL}>
                  {lastReport?.reportTime ?? '—'}
                </TableCell>
                {dates.map((date) => (
                  <TableCell key={date} className={NUMBER_CELL}>
                    —
                  </TableCell>
                ))}
                <TableCell className={NUMBER_CELL}>
                  {dayEndTime || '—'}
                </TableCell>
                <TableCell />
              </TableRow>

              {LOTTO_SECTIONS.map((section) => (
                <Fragment key={section.title}>
                  <TableRow className="bg-muted/50">
                    <TableCell colSpan={columnCount} className="font-bold">
                      {section.title}
                    </TableCell>
                  </TableRow>
                  {section.rows.map((row) => {
                    const bold = row.kind === 'subtotal' || row.bold === true;
                    return (
                      <TableRow key={row.key}>
                        <TableCell className={bold ? 'font-bold' : undefined}>
                          {row.label}
                        </TableCell>
                        <TableCell className={NUMBER_CELL}>
                          {formatCentsAsAmount(previousDay[row.key])}
                        </TableCell>
                        {[...dates, null].map((date) => {
                          // A null date is the day-end column.
                          const column = date ?? 'dayEnd';
                          const shortName = date ?? 'Day end';
                          return row.kind === 'input' ? (
                            <TableCell key={column}>
                              <FormField
                                control={form.control}
                                name={
                                  date
                                    ? `rows.${row.key}.days.${date}`
                                    : `rows.${row.key}.dayEnd`
                                }
                                defaultValue=""
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        aria-label={`${section.title} ${row.label} - ${shortName}`}
                                        inputMode="decimal"
                                        placeholder="0.00"
                                        autoComplete="off"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </TableCell>
                          ) : (
                            <TableCell
                              key={column}
                              className={`${NUMBER_CELL} font-bold`}
                              data-testid={`lotto-${column}-${row.key}`}
                            >
                              {formatCentsAsAmount(
                                (date ? days[date] : dayEnd)[row.key],
                              )}
                            </TableCell>
                          );
                        })}
                        <TableCell
                          className={`${NUMBER_CELL} font-bold`}
                          data-testid={`lotto-net-${row.key}`}
                        >
                          {formatCentsAsAmount(net[row.key])}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </form>
    </Form>
  );
}
