import { useState } from 'react';
import {
  createTrip,
  fetchDrivers,
  fetchForecasts,
  fetchOutages,
  fetchSites,
  fetchTrailers,
  fetchTrucks,
} from '@/features/dispatch/api';
import { useAction, useLoad } from '@/features/dispatch/hooks';
import type { UseLoad } from '@/features/dispatch/types';
import { localDateString } from '@/lib/date';
import { EMPTY_COMPARTMENT, MAX_LOADS } from './constants';
import { buildTripRequest } from './plan';
import type { LoadDraft, PlanDraft, PlanOptions } from './types';

async function fetchPlanOptions(): Promise<PlanOptions> {
  const [drivers, trucks, trailers, outages, forecasts, sites] =
    await Promise.all([
      fetchDrivers(),
      fetchTrucks(),
      fetchTrailers(),
      fetchOutages(),
      fetchForecasts(),
      fetchSites(),
    ]);
  return { drivers, trucks, trailers, outages, forecasts, sites };
}

export const usePlanOptions = (): UseLoad<PlanOptions> =>
  useLoad(fetchPlanOptions);

const newLoad = (compartments: number): LoadDraft => ({
  key: crypto.randomUUID(),
  terminal: '',
  compartments: Array.from({ length: compartments }, () => ({
    ...EMPTY_COMPARTMENT,
  })),
});

export function usePlanForm(
  options: PlanOptions,
  onPlanned: () => void,
): {
  draft: PlanDraft;
  capacities: number[];
  canAddLoad: boolean;
  setField: (
    field: 'plannedDate' | 'origin' | 'truckId' | 'driverId',
    value: string,
  ) => void;
  setTrailer: (trailerId: string) => void;
  setLoad: (load: LoadDraft) => void;
  addLoad: () => void;
  removeLoad: (key: string) => void;
  submit: () => Promise<void>;
  busy: boolean;
  error: string | null;
} {
  const [draft, setDraft] = useState<PlanDraft>(() => ({
    plannedDate: localDateString(new Date()),
    origin: '',
    truckId: '',
    trailerId: '',
    driverId: '',
    loads: [],
  }));
  const [problem, setProblem] = useState<string | null>(null);
  const action = useAction();
  const capacitiesOf = (trailerId: string): number[] =>
    options.trailers.find((t) => String(t.id) === trailerId)
      ?.compartmentLitres ?? [];
  const capacities = capacitiesOf(draft.trailerId);

  const submit = async (): Promise<void> => {
    const built = buildTripRequest(draft, capacities, options.forecasts);
    if ('error' in built) {
      setProblem(built.error);
      return;
    }
    setProblem(null);
    if (await action.run(() => createTrip(built.request))) onPlanned();
  };

  return {
    draft,
    capacities,
    // A load is filled by the trailer's compartments, so both have to be known.
    canAddLoad:
      draft.driverId !== '' &&
      draft.trailerId !== '' &&
      draft.loads.length < MAX_LOADS,
    setField: (field, value) => setDraft((d) => ({ ...d, [field]: value })),
    // Compartments belong to the trailer, so another trailer starts them over.
    setTrailer: (trailerId) =>
      setDraft((d) => ({
        ...d,
        trailerId,
        loads: d.loads.map((load) => ({
          ...newLoad(capacitiesOf(trailerId).length),
          terminal: load.terminal,
        })),
      })),
    setLoad: (next) =>
      setDraft((d) => ({
        ...d,
        loads: d.loads.map((load) => (load.key === next.key ? next : load)),
      })),
    addLoad: () =>
      setDraft((d) => ({
        ...d,
        loads: [...d.loads, newLoad(capacitiesOf(d.trailerId).length)],
      })),
    removeLoad: (key) =>
      setDraft((d) => ({ ...d, loads: d.loads.filter((l) => l.key !== key) })),
    submit,
    busy: action.busy,
    error: problem ?? action.error,
  };
}
