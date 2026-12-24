import type { ShiftOwner } from '@/lib/ipc';
import { START_BLOCKED } from './constants';
import { startLocalShift } from './local';
import type { ShiftStart } from './types';

/**
 * Starts the cashier's shift on this computer's till without asking them anything. Which of the day's shifts it
 * belongs to is not decided here: a supervisor or manager assigns it on the review screen. Says why when it cannot.
 */
export async function startTillShift(
  userId: number,
  who?: ShiftOwner,
): Promise<ShiftStart> {
  if ((await window.api?.device.getKind()) === 'office')
    return { status: 'blocked', reason: START_BLOCKED.notATill };
  const tillNumber = (await window.api?.device.getTill()) ?? null;
  if (tillNumber === null)
    return { status: 'blocked', reason: START_BLOCKED.noTill };

  const shift = await startLocalShift(userId, { tillNumber }, who);
  return { status: 'started', shift };
}
