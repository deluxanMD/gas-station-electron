import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import {
  deleteRecord,
  fetchTrailers,
  fetchTrucks,
  saveRecord,
} from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import { RecordList } from '@/features/dispatch/record-form';
import { LitreChips } from '@/features/dispatch/record-form/chip-list';
import { plainBody, trailerBody } from '@/features/dispatch/setup/body';
import {
  TRAILER_COLUMNS,
  TRAILER_FIELDS,
  TRUCK_COLUMNS,
  TRUCK_FIELDS,
} from '@/features/dispatch/setup/constants';
import type { Fleet, FleetScreenProps } from './types';

async function fetchFleet(): Promise<Fleet> {
  const [trucks, trailers] = await Promise.all([
    fetchTrucks(),
    fetchTrailers(),
  ]);
  return { trucks, trailers };
}

export function FleetScreen({ onExit }: FleetScreenProps): JSX.Element {
  const load = useLoad(fetchFleet);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-sidebar px-8 py-6 text-sidebar-foreground">
        <h1 className="text-2xl font-light">Trucks &amp; Trailers</h1>
        <Button variant="secondary" onClick={onExit}>
          Back to home
        </Button>
      </section>
      {/* Filled column by column: each form sits above its own table, and the rows line up. */}
      <Loaded load={load}>
        {({ trucks, trailers }) => (
          <div className="grid gap-4 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-[auto_auto]">
            <RecordList
              split
              noun="truck"
              columns={TRUCK_COLUMNS}
              fields={TRUCK_FIELDS}
              toBody={plainBody}
              save={(id, body) => saveRecord('trucks', id, body)}
              remove={(id) => deleteRecord('trucks', id)}
              onSaved={load.reload}
              items={trucks.map((t) => ({
                id: t.id,
                active: t.active,
                title: t.unitNumber,
                cells: [t.plate],
                values: { unitNumber: t.unitNumber, plate: t.plate ?? '' },
              }))}
            />
            <RecordList
              split
              noun="trailer"
              columns={TRAILER_COLUMNS}
              fields={TRAILER_FIELDS}
              toBody={trailerBody}
              save={(id, body) => saveRecord('trailers', id, body)}
              remove={(id) => deleteRecord('trailers', id)}
              onSaved={load.reload}
              items={trailers.map((t) => ({
                id: t.id,
                active: t.active,
                title: t.unitNumber,
                cells: [
                  t.plate,
                  <LitreChips key="sizes" sizes={t.compartmentLitres} />,
                ],
                values: {
                  unitNumber: t.unitNumber,
                  plate: t.plate ?? '',
                  compartmentLitres: t.compartmentLitres.join(', '),
                },
              }))}
            />
          </div>
        )}
      </Loaded>
    </div>
  );
}
