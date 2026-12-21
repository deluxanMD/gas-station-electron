import { claimTillSlot, fetchOwnAssignmentsToday } from '@/features/roster/api';
import { ApiError, OfflineError } from '@/lib/api';
import { localDateString } from '@/lib/date';
import type { ShiftOwner } from '@/lib/ipc';
import { UserRole } from '@/features/auth/constants';
import { fetchShiftsToday } from './api';
import { START_BLOCKED, wrongTill } from './constants';
import { startLocalShift } from './local';
import type { ShiftAssignment } from '@/features/roster/types';
import type { ShiftStart } from './types';

// The slots of today this cashier already has a shift in, here or on another device.
async function workedSlots(userId: number): Promise<Set<number>> {
  const today = localDateString(new Date());
  try {
    const shifts = await fetchShiftsToday(UserRole.Cashier);
    return new Set(
      shifts
        .filter((s) => s.userId === userId && s.businessDate === today)
        .map((s) => s.slotNumber)
        .filter((slot) => slot !== null),
    );
  } catch (error) {
    // With no server and nothing saved there is nothing to compare with; this device still refuses a clash.
    if (error instanceof OfflineError) return new Set();
    throw error;
  }
}

/**
 * Starts the cashier's shift without asking them anything: the till is this computer's and the slot is the one a
 * manager or supervisor put them on today, or, with none, the one they are in now. Says why when it cannot.
 */
export async function startAssignedShift(
  userId: number,
  who?: ShiftOwner,
): Promise<ShiftStart> {
  if ((await window.api?.device.getKind()) === 'office')
    return { status: 'blocked', reason: START_BLOCKED.notATill };
  const tillNumber = (await window.api?.device.getTill()) ?? null;
  if (tillNumber === null)
    return { status: 'blocked', reason: START_BLOCKED.noTill };

  let assignments: ShiftAssignment[];
  try {
    assignments = await fetchOwnAssignmentsToday();
    // Nobody rostered them: they take this till for the slot they are in now.
    if (assignments.length === 0) {
      await claimTillSlot(tillNumber);
      assignments = await fetchOwnAssignmentsToday();
    }
  } catch (error) {
    if (error instanceof OfflineError)
      return { status: 'blocked', reason: START_BLOCKED.offline };
    if (error instanceof ApiError && error.status === 409)
      return { status: 'blocked', reason: START_BLOCKED.taken };
    throw error;
  }
  if (assignments.length === 0)
    return { status: 'blocked', reason: START_BLOCKED.noSlot };

  const worked = await workedSlots(userId);
  const open = assignments.filter((a) => !worked.has(a.slotNumber));
  if (open.length === 0)
    return { status: 'blocked', reason: START_BLOCKED.worked };
  // The cashier works the till the manager gave them, and only on the computer of that till.
  const mine = open.find((a) => a.tillNumber === tillNumber);
  if (!mine)
    return {
      status: 'blocked',
      reason: wrongTill(open[0].tillNumber, tillNumber),
    };
  const { slotNumber } = mine;

  const shift = await startLocalShift(userId, { tillNumber, slotNumber }, who);
  return { status: 'started', shift };
}
