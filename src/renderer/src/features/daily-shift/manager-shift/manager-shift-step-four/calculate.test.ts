import { describe, expect, it } from 'vitest';
import {
  NO_LAST_REPORT,
  ZERO_INPUTS,
  buildLottoReports,
  fullDayDates,
  periodProblem,
} from './calculate';
import { EMPTY_LOTTO_REPORTS } from './constants';

const lastOn = (reportDate: string): typeof NO_LAST_REPORT => ({
  amounts: { ...ZERO_INPUTS, onlineNetSales: 30_000 },
  reportDate,
  reportTime: '22:00',
});

describe('fullDayDates', () => {
  it('gives one date for each midnight since the last report', () => {
    const previous = lastOn('2026-12-30');
    expect(fullDayDates(previous, '2026-12-30T23:00')).toEqual([]);
    expect(fullDayDates(previous, '2026-12-31T06:00')).toEqual(['2026-12-30']);
    expect(fullDayDates(previous, '2027-01-02T06:00')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
  });

  it('gives none without a last report or a day end', () => {
    expect(fullDayDates(NO_LAST_REPORT, '2026-12-31T06:00')).toEqual([]);
    expect(fullDayDates(lastOn('2026-12-30'), '')).toEqual([]);
  });
});

describe('periodProblem', () => {
  it('rejects a day end before the last report or implausibly long after', () => {
    const previous = lastOn('2026-12-20');
    expect(periodProblem(previous, '2026-12-20T21:00')).toMatch(/after/);
    expect(periodProblem(previous, '2027-12-20T21:00')).toMatch(/more than/);
    expect(periodProblem(previous, '2026-12-21T21:00')).toBeNull();
  });
});

describe('buildLottoReports', () => {
  it('nets the full days and the day end against the last report', () => {
    const report = buildLottoReports(
      {
        dayEndAt: '2026-12-22T21:00',
        rows: {
          ...EMPTY_LOTTO_REPORTS.rows,
          onlineNetSales: {
            dayEnd: '100',
            // The last date is outside the period, so it is left out.
            days: {
              '2026-12-20': '500',
              '2026-12-21': '400',
              '2026-12-25': '9',
            },
          },
        },
      },
      lastOn('2026-12-20'),
    );
    expect(report.fullDays.map(({ date }) => date)).toEqual([
      '2026-12-20',
      '2026-12-21',
    ]);
    // 500 + 400 + 100 - 300 already counted.
    expect(report.netOnlineCents).toBe(70_000);
  });
});
