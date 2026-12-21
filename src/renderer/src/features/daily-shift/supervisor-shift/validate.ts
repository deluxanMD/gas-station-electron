import { EMPTY_FUEL_DELIVERY } from './supervisor-shift-step-two/constants';
import { fuelDeliverySchema } from './supervisor-shift-step-two/schema';
import {
  DIP_PRODUCTS,
  EMPTY_FUEL_DIPS,
} from './supervisor-shift-step-three/constants';
import { fuelDipsSchema } from './supervisor-shift-step-three/schema';
import { parseAmountToCents } from '@/lib/money';
import type {
  FuelDeliveryEntry,
  FuelDipsData,
  SupervisorCheck,
  SupervisorDrafts,
  SupervisorStepId,
  SupervisorStepProblem,
} from './types';

export const SUPERVISOR_STEP_TITLES: Record<SupervisorStepId, string> = {
  'fuel-delivery': 'Fuel Delivery',
  'fuel-dips': 'Add Fuel Dips',
};

const problem = (id: SupervisorStepId): SupervisorStepProblem => ({
  id,
  title: SUPERVISOR_STEP_TITLES[id],
});

/**
 * The checks the steps skip while the supervisor moves through them, made once on both forms together when the day is
 * finished. A delivery is optional, so a blank delivery form is no delivery; a step never opened counts as empty.
 */
export function checkSupervisorDay(drafts: SupervisorDrafts): SupervisorCheck {
  const deliveryValues = drafts.fuelDelivery ?? EMPTY_FUEL_DELIVERY;
  const noDelivery = Object.values(deliveryValues).every(
    (value) => value.trim() === '',
  );
  const delivery = noDelivery
    ? null
    : fuelDeliverySchema.safeParse(deliveryValues);
  const dips = fuelDipsSchema.safeParse(drafts.fuelDips ?? EMPTY_FUEL_DIPS);

  if ((delivery !== null && !delivery.success) || !dips.success) {
    return {
      ok: false,
      problems: [
        ...(delivery === null || delivery.success
          ? []
          : [problem('fuel-delivery')]),
        ...(dips.success ? [] : [problem('fuel-dips')]),
      ],
    };
  }

  const fuelDelivery: FuelDeliveryEntry | null =
    delivery === null || !delivery.success
      ? null
      : {
          date: delivery.data.date,
          bolNumber: delivery.data.bolNumber.trim(),
          regCentiLitres: parseAmountToCents(delivery.data.reg),
          premCentiLitres: parseAmountToCents(delivery.data.prem),
          dieselCentiLitres: parseAmountToCents(delivery.data.diesel),
          totalCentiLitres: parseAmountToCents(delivery.data.total),
        };
  const fuelDips: FuelDipsData = {
    date: dips.data.date,
    time: dips.data.time,
    products: dips.data.products.map((product, index) => ({
      product: DIP_PRODUCTS[index],
      tcVolumeCentiLitres: parseAmountToCents(product.tcVolume),
      ullage90CentiLitres: parseAmountToCents(product.ullage90),
    })),
  };
  return { ok: true, fuelDelivery, fuelDips };
}
