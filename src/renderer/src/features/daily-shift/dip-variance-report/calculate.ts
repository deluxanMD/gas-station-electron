import { BLEND_SHARES } from './constants';
import type {
  DipDayFigures,
  DipRowFigures,
  FuelVarianceDay,
  PendingDayEntries,
  TankVolumes,
} from './types';

const NO_TANK: Omit<DipRowFigures, 'dispensed'> = {
  opening: null,
  delivery: null,
  theoretical: null,
  actual: null,
  variance: null,
  variancePct: null,
};

// Opening is yesterday's dip; theoretical is what should be left after the delivery and everything drawn from the
// tank; variance is the dip against that.
function tankRow(
  opening: number | null,
  delivery: number,
  drawn: number,
  dispensed: number,
  actual: number | null,
): DipRowFigures {
  const theoretical = opening === null ? null : opening + delivery - drawn;
  const variance =
    theoretical === null || actual === null ? null : actual - theoretical;
  return {
    opening,
    delivery,
    dispensed,
    theoretical,
    actual,
    variance,
    variancePct:
      variance === null || dispensed === 0
        ? null
        : (variance / dispensed) * 100,
  };
}

/**
 * The report for one day. `previous` is the day before (its dip is today's opening stock); `pending` holds what the
 * supervisor has typed for this day and not saved yet, which counts as well as what is already saved.
 */
export function calculateDay(
  day: FuelVarianceDay | undefined,
  previous: FuelVarianceDay | undefined,
  pending?: PendingDayEntries,
): DipDayFigures {
  const sold = day?.dispensed ?? {
    reg87: 0,
    extra89: 0,
    supr91: 0,
    plus93: 0,
    diesel: 0,
  };
  const saved = day?.delivered ?? { regular: 0, premium: 0, diesel: 0 };
  const delivered: TankVolumes = {
    regular: saved.regular + (pending?.delivery?.regular ?? 0),
    premium: saved.premium + (pending?.delivery?.premium ?? 0),
    diesel: saved.diesel + (pending?.delivery?.diesel ?? 0),
  };
  const dip = pending?.dip ?? day?.dip ?? null;
  const opening = previous?.dip ?? null;
  const { extra89, supr91 } = BLEND_SHARES;

  return {
    'reg-e-87': tankRow(
      opening?.regular ?? null,
      delivered.regular,
      sold.reg87 +
        sold.extra89 * extra89.regular +
        sold.supr91 * supr91.regular,
      sold.reg87,
      dip?.regular ?? null,
    ),
    'extr-e-89': { ...NO_TANK, dispensed: sold.extra89 },
    'supr-e-91': { ...NO_TANK, dispensed: sold.supr91 },
    'eplus-93': tankRow(
      opening?.premium ?? null,
      delivered.premium,
      sold.plus93 +
        sold.extra89 * extra89.premium +
        sold.supr91 * supr91.premium,
      sold.plus93,
      dip?.premium ?? null,
    ),
    diesel: tankRow(
      opening?.diesel ?? null,
      delivered.diesel,
      sold.diesel,
      sold.diesel,
      dip?.diesel ?? null,
    ),
  };
}
