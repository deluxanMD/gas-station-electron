import type { JSX } from 'react';
import {
  fetchOutages,
  fetchTrailers,
  fetchTrucks,
} from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import type { EquipmentData } from './types';
import { EquipmentView } from './view';

async function fetchEquipment(): Promise<EquipmentData> {
  const [trucks, trailers, outages] = await Promise.all([
    fetchTrucks(),
    fetchTrailers(),
    fetchOutages(),
  ]);
  return { trucks, trailers, outages };
}

export function Equipment(): JSX.Element {
  const load = useLoad(fetchEquipment);
  return (
    <Loaded load={load}>
      {(data) => <EquipmentView data={data} onChanged={load.reload} />}
    </Loaded>
  );
}
