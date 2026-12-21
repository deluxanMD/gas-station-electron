import { apiRequest } from '@/lib/api';
import { cachedRead } from '@/lib/cached-read';
import type { FuelVarianceDay, FuelVarianceResponse } from './types';

// What was dispensed, delivered and dipped on each business day from `from` to `to` (inclusive).
export async function fetchFuelVariance(
  from: string,
  to: string,
): Promise<FuelVarianceDay[]> {
  return cachedRead(`fuel-variance|${from}|${to}`, async () => {
    const body = await apiRequest<FuelVarianceResponse>(
      `fuel-variance?from=${from}&to=${to}`,
      undefined,
      'Unable to load the fuel figures.',
    );
    return body.data;
  });
}
