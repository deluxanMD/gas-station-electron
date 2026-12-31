import type { FuelProduct } from '@/features/dispatch/constants';
import type {
  CreateTripRequest,
  Outage,
  SiteForecast,
} from '@/features/dispatch/types';
import type { EquipmentType } from '@/features/dispatch/constants';
import type { CompartmentDraft, LoadDraft, PlanDraft } from './types';

export const isOutOfRotation = (
  outages: Outage[],
  type: EquipmentType,
  id: number,
  date: string,
): boolean =>
  outages.some(
    (o) =>
      o.equipmentType === type &&
      o.equipmentId === id &&
      o.fromDate <= date &&
      (o.toDate === null || o.toDate >= date),
  );

/** Room left in a site's tank for this compartment, after every other compartment of the trip bound for it. */
export function roomFor(
  forecasts: SiteForecast[],
  loads: LoadDraft[],
  siteId: number,
  product: FuelProduct,
  except?: CompartmentDraft,
): number | null {
  const available =
    forecasts
      .find((f) => f.siteId === siteId)
      ?.tanks.find((t) => t.product === product)?.availableLitres ?? null;
  if (available === null) return null;
  const taken = loads
    .flatMap((load) => load.compartments)
    .filter(
      (c) =>
        c !== except && c.product === product && c.siteId === String(siteId),
    )
    .reduce((sum, c) => sum + (Number(c.litres) || 0), 0);
  return Math.max(0, available - taken);
}

export const isUsed = (c: CompartmentDraft): boolean =>
  c.product !== '' || c.siteId !== '' || c.litres !== '';

// What is wrong with one compartment that has something in it, or null. `room` is what its site can still take.
export function compartmentProblem(
  c: CompartmentDraft,
  capacity: number,
  room: number | null,
): string | null {
  const litres = Number(c.litres);
  if (c.product === '' || c.siteId === '' || !(litres > 0))
    return 'choose fuel, site and litres.';
  if (litres > capacity) return `holds ${capacity} L at most.`;
  return room === null || litres > room
    ? 'the site does not have the ullage.'
    : null;
}

// Returns what is wrong, or the request to send. Compartments left empty are simply not filled.
export function buildTripRequest(
  draft: PlanDraft,
  capacities: number[],
  forecasts: SiteForecast[],
): { error: string } | { request: CreateTripRequest } {
  if (!draft.plannedDate) return { error: 'Choose the delivery date.' };
  if (!draft.origin.trim())
    return { error: 'Enter where the truck starts from.' };
  if (!draft.truckId || !draft.trailerId || !draft.driverId)
    return { error: 'Choose a truck, trailer and driver.' };

  if (draft.loads.length === 0) return { error: 'Add a load.' };

  const loads: CreateTripRequest['loads'] = [];
  for (const [index, load] of draft.loads.entries()) {
    const label = `Load ${index + 1}`;
    if (!load.terminal.trim())
      return { error: `${label}: enter the pickup terminal.` };
    const compartments: CreateTripRequest['loads'][number]['compartments'] = [];
    for (const [i, c] of load.compartments.entries()) {
      if (!isUsed(c)) continue;
      const siteId = Number(c.siteId);
      const room =
        c.product === ''
          ? null
          : roomFor(forecasts, draft.loads, siteId, c.product, c);
      const problem = compartmentProblem(c, capacities[i], room);
      if (problem || c.product === '')
        return { error: `${label}, compartment ${i + 1}: ${problem}` };
      const litres = Number(c.litres);
      compartments.push({
        compartmentNumber: i + 1,
        product: c.product,
        litres,
        siteId,
      });
    }
    if (compartments.length === 0)
      return { error: `${label}: fill at least one compartment.` };
    loads.push({ terminal: load.terminal.trim(), compartments });
  }

  return {
    request: {
      plannedDate: draft.plannedDate,
      origin: draft.origin.trim(),
      truckId: Number(draft.truckId),
      trailerId: Number(draft.trailerId),
      driverId: Number(draft.driverId),
      loads,
    },
  };
}

/** Litres each site is due to receive over the whole trip, per product. */
export function unloadTotals(
  loads: LoadDraft[],
): { siteId: number; product: FuelProduct; litres: number }[] {
  const totals = new Map<
    string,
    { siteId: number; product: FuelProduct; litres: number }
  >();
  for (const c of loads.flatMap((load) => load.compartments)) {
    const litres = Number(c.litres);
    if (c.product === '' || c.siteId === '' || !(litres > 0)) continue;
    const key = `${c.siteId}:${c.product}`;
    const sum = totals.get(key)?.litres ?? 0;
    totals.set(key, {
      siteId: Number(c.siteId),
      product: c.product,
      litres: sum + litres,
    });
  }
  return [...totals.values()];
}
