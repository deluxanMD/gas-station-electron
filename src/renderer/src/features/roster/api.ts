import { apiRequest } from '@/lib/api';
import { cachedRead } from '@/lib/cached-read';
import { addDays, localDateString } from '@/lib/date';
import { UserRole } from '@/features/auth/constants';
import type { ShiftWithUser } from '@/features/shift/types';
import type { AssignTillSlotInput, Cashier, ShiftAssignment } from './types';

// How far ahead a cashier's slots are kept on the computer, for signing in with no server.
const DAYS_KEPT = 14;

interface RosterResponse<T> {
  data: T;
}

export async function fetchAssignments(
  from: string,
  to: string = from,
): Promise<ShiftAssignment[]> {
  const body = await apiRequest<RosterResponse<ShiftAssignment[]>>(
    `shift-assignments?from=${from}&to=${to}`,
    undefined,
    'Unable to load the roster.',
  );
  return body.data;
}

// The cashiers' shifts that started on a day, for the board of tills.
export async function fetchShiftsOn(date: string): Promise<ShiftWithUser[]> {
  const body = await apiRequest<RosterResponse<ShiftWithUser[]>>(
    `shifts?date=${date}&role=${UserRole.Cashier}`,
    undefined,
    'Unable to load the tills.',
  );
  return body.data;
}

export async function fetchCashiers(): Promise<Cashier[]> {
  const body = await apiRequest<RosterResponse<Cashier[]>>(
    'shift-assignments/cashiers',
    undefined,
    'Unable to load the cashiers.',
  );
  return body.data;
}

// Sets this computer up as a till: the server gives it the next free number, which it keeps for good.
export async function registerThisTill(): Promise<number> {
  const deviceId = await window.api.device.getId();
  const body = await apiRequest<RosterResponse<{ tillNumber: number }>>(
    'tills',
    { method: 'POST', body: JSON.stringify({ deviceId }) },
    'Unable to set up this computer as a till.',
  );
  await window.api.device.setTill(body.data.tillNumber);
  return body.data.tillNumber;
}

export async function assignTillSlot(
  input: AssignTillSlotInput,
): Promise<void> {
  await apiRequest(
    'shift-assignments',
    { method: 'PUT', body: JSON.stringify(input) },
    'Unable to save the roster.',
  );
}

/** The signed-in cashier's till and slot assignments for today, by slot. The coming days are saved too, for when offline. */
export async function fetchOwnAssignmentsToday(): Promise<ShiftAssignment[]> {
  const now = new Date();
  const today = localDateString(now);
  const assignments = await cachedRead('roster-own', () =>
    fetchAssignments(today, localDateString(addDays(now, DAYS_KEPT))),
  );
  return assignments
    .filter((a) => a.businessDate === today)
    .sort((a, b) => a.slotNumber - b.slotNumber);
}

// Hours of one slot: a day is 3 slots of 8 hours, so slot 1 is 00:00-07:59, slot 2 08:00-15:59 and slot 3 16:00-23:59.
const SLOT_HOURS = 8;

/** The slot a moment falls in. */
export function slotAt(moment: Date): number {
  return Math.floor(moment.getHours() / SLOT_HOURS) + 1;
}

/** Puts the signed-in cashier on this computer's till for the slot they are in now, when nobody holds it. */
export async function claimTillSlot(tillNumber: number): Promise<void> {
  const now = new Date();
  await apiRequest(
    'shift-assignments/claim',
    {
      method: 'POST',
      body: JSON.stringify({
        date: localDateString(now),
        slotNumber: slotAt(now),
        tillNumber,
      }),
    },
    'Unable to take this till.',
  );
}
