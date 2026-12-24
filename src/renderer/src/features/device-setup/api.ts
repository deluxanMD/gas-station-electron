import { apiRequest } from '@/lib/api';

// Sets this computer up as a till: the server gives it the next free number, which it keeps for good.
export async function registerThisTill(): Promise<number> {
  const deviceId = await window.api.device.getId();
  const body = await apiRequest<{ data: { tillNumber: number } }>(
    'tills',
    { method: 'POST', body: JSON.stringify({ deviceId }) },
    'Unable to set up this computer as a till.',
  );
  await window.api.device.setTill(body.data.tillNumber);
  return body.data.tillNumber;
}
