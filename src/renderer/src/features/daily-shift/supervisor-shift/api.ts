import type { ShiftWriteInput } from '@/lib/ipc';
import { buildFuelDeliveryRequest } from './supervisor-shift-step-two/api';
import { buildFuelDipsRequest } from './supervisor-shift-step-three/api';
import type { FuelDeliveryEntry, FuelDipsData } from './types';
import type { DayRecordIds } from '@/features/shift/types';

// What the steps collected, as records for the sync engine to send: the delivery if one was entered, and dips.
export function buildSupervisorWrites(
  ids: DayRecordIds,
  data: {
    fuelDelivery: FuelDeliveryEntry | null;
    fuelDips: FuelDipsData;
  },
): ShiftWriteInput[] {
  const writes: ShiftWriteInput[] = [];
  if (data.fuelDelivery) {
    writes.push({
      entity: 'fuel-delivery',
      path: 'fuel-deliveries',
      payload: { ...buildFuelDeliveryRequest(ids, data.fuelDelivery) },
    });
  }
  writes.push({
    entity: 'fuel-dip',
    path: 'fuel-dips',
    payload: { ...buildFuelDipsRequest(ids, data.fuelDips) },
  });
  return writes;
}
