import { apiRequest } from '@/lib/api';
import { cachedRead } from '@/lib/cached-read';
import type {
  LottoPreviousDay,
  LottoReportsData,
} from '@/features/daily-shift/manager-shift/types';
import { LOTTO_SLIP_TYPE } from './constants';
import type {
  LatestLottoDayEndResponse,
  LottoReportRequest,
  LottoSlipRequest,
} from './types';
import type { DayRecordIds } from '@/features/shift/types';

const orNull = (value: string | null): string | null =>
  value === '' ? null : value;

// The last report's day-end slip the Net was taken against, one slip per full day, then today's. Amounts are cents.
export function buildLottoReportRequest(
  ids: DayRecordIds,
  data: LottoReportsData,
): LottoReportRequest {
  const { previousDay } = data;
  return {
    ...ids,
    slips: [
      {
        slipType: LOTTO_SLIP_TYPE.previousDay,
        reportDate: orNull(previousDay.reportDate),
        reportTime: orNull(previousDay.reportTime),
        amounts: previousDay.amounts,
      },
      ...data.fullDays.map(({ date, amounts }): LottoSlipRequest => ({
        slipType: LOTTO_SLIP_TYPE.fullDay,
        reportDate: date,
        reportTime: null,
        amounts,
      })),
      {
        slipType: LOTTO_SLIP_TYPE.dayEnd,
        reportDate: orNull(data.dayEndDate),
        reportTime: orNull(data.dayEndTime),
        amounts: data.dayEnd,
      },
    ],
  };
}

// The latest saved day-end slip: the next report's previous-day figures.
export async function fetchLatestLottoDayEnd(): Promise<LottoPreviousDay | null> {
  return cachedRead('lotto-reports-latest', async () => {
    const body = await apiRequest<LatestLottoDayEndResponse>(
      'lotto-reports/latest',
      undefined,
      'Unable to load the previous day figures.',
    );
    return body.data;
  });
}
