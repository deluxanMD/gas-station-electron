const DEFAULT_TILL_COUNT = 4;

function readTillCount(raw: string | undefined): number {
  const count = Number(raw);
  return Number.isInteger(count) && count > 0 ? count : DEFAULT_TILL_COUNT;
}

// The shop's tills; a day is worked in 3 slots of 8 hours on each, so 4 tills make 12 unique shifts a day.
export const TILL_COUNT = readTillCount(
  import.meta.env.RENDERER_VITE_TILL_COUNT,
);
export const SLOT_COUNT = 3;

// Why a cashier's shift did not start by itself.
export const START_BLOCKED = {
  noTill:
    'This computer has not been set up yet. Ask a manager or supervisor to sign in on it and set it up.',
  notATill: 'This computer is not a till. Sign in on a computer at your till.',
  noSlot:
    'You have no till and slot today. Ask a manager or supervisor to assign them.',
  taken:
    'This till is already taken for the current slot. Ask a manager or supervisor to assign you.',
  offline:
    'Unable to get your slot: the server cannot be reached and none is saved on this computer.',
  worked: 'You have already worked your slot today.',
} as const;

// The cashier is on another till than this computer.
export const wrongTill = (assigned: number, here: number): string =>
  `You are assigned to Till ${assigned}, and this computer is Till ${here}. Sign in at Till ${assigned}.`;
