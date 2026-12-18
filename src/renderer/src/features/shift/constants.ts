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
