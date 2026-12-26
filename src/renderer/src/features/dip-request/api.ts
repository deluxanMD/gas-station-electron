import { apiRequest } from '@/lib/api';
import { localDateString } from '@/lib/date';
import type { DipRequest, SpotDipValues } from './types';

// A computer nobody has placed is at the first site, as the server assumes for its records.
const FIRST_SITE_ID = 1;

export async function fetchDipRequest(): Promise<DipRequest | null> {
  const siteId = (await window.api?.device.getSite()) ?? FIRST_SITE_ID;
  const body = await apiRequest<{ data: DipRequest[] }>(
    `dip-requests?siteId=${siteId}`,
  );
  return body.data[0] ?? null;
}

// Sent straight away, not queued: dispatch is waiting for it.
export async function sendSpotDip(
  userId: number,
  siteId: number,
  values: SpotDipValues,
): Promise<void> {
  const now = new Date();
  const litres = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, Number(value)]),
  );
  await apiRequest('fuel-dips', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      siteId,
      isSpot: true,
      businessDate: localDateString(now),
      dipAt: now.toISOString(),
      ...litres,
    }),
  });
}
