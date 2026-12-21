import type {
  PendingDayEntries,
  TankVolumes,
} from '@/features/daily-shift/dip-variance-report/types';
import { DIP_PRODUCTS } from '@/features/daily-shift/supervisor-shift/supervisor-shift-step-three/constants';
import type { SupervisorDrafts } from '@/features/daily-shift/supervisor-shift/types';
import { isValidAmount, parseAmountToCents } from '@/lib/money';

const toLitres = (value: string): number | null => {
  const trimmed = value.trim();
  return isValidAmount(trimmed) ? parseAmountToCents(trimmed) / 100 : null;
};

const asTanks = (values: (number | null)[]): TankVolumes | null => {
  const [regular, premium, diesel] = values;
  return regular === null ||
    premium === null ||
    diesel === null ||
    regular === undefined ||
    premium === undefined ||
    diesel === undefined
    ? null
    : { regular, premium, diesel };
};

// What the supervisor typed in the delivery and dips steps, counted in the report before it is saved. A figure that
// is not a valid amount yet leaves that whole entry out (the final check will ask for it).
export function pendingFromDrafts(drafts: SupervisorDrafts): PendingDayEntries {
  const delivery = drafts.fuelDelivery;
  const dips = drafts.fuelDips;
  return {
    delivery: delivery
      ? asTanks([
          toLitres(delivery.reg),
          toLitres(delivery.prem),
          toLitres(delivery.diesel),
        ])
      : null,
    dip: dips
      ? asTanks(
          DIP_PRODUCTS.map((_, index) =>
            toLitres(dips.products[index]?.tcVolume ?? ''),
          ),
        )
      : null,
  };
}
