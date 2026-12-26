import { apiRequest } from '@/lib/api';
import { cachedRead } from '@/lib/cached-read';
import type { FuelVarianceDay, FuelVarianceResponse } from './types';

// What was dispensed, delivered and dipped on each business day from `from` to `to` (inclusive).
export async function fetchFuelVariance(
  from: string,
  to: string,
): Promise<FuelVarianceDay[]> {
  // The figures are those of the station this computer is at.
  const siteId = (await window.api?.device.getSite()) ?? null;
  const site = siteId === null ? '' : `&siteId=${siteId}`;
  return cachedRead(`fuel-variance|${from}|${to}${site}`, async () => {
    const body = await apiRequest<FuelVarianceResponse>(
      `fuel-variance?from=${from}&to=${to}${site}`,
      undefined,
      'Unable to load the fuel figures.',
    );
    return body.data;
  });
}
