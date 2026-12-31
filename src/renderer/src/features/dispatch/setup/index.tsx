import type { JSX } from 'react';
import {
  fetchDrivers,
  fetchSites,
  fetchTrailers,
  fetchTrucks,
  saveRecord,
} from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import { RecordList } from '@/features/dispatch/record-form';
import { LitreChips } from '@/features/dispatch/record-form/chip-list';
import { plainBody, trailerBody } from './body';
import {
  DRIVER_FIELDS,
  SITE_FIELDS,
  TRAILER_COLUMNS,
  TRAILER_FIELDS,
  TRUCK_COLUMNS,
  TRUCK_FIELDS,
} from './constants';
import type { SetupData } from './types';

async function fetchSetup(): Promise<SetupData> {
  const [drivers, trucks, trailers, sites] = await Promise.all([
    fetchDrivers(),
    fetchTrucks(),
    fetchTrailers(),
    fetchSites(),
  ]);
  return { drivers, trucks, trailers, sites };
}

export function Setup(): JSX.Element {
  const load = useLoad(fetchSetup);

  return (
    <Loaded load={load}>
      {({ drivers, trucks, trailers, sites }) => (
        <div className="max-w-4xl space-y-4">
          <RecordList
            noun="driver"
            columns={['Phone', 'Email']}
            fields={DRIVER_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('drivers', id, body)}
            onSaved={load.reload}
            items={drivers.map((d) => ({
              id: d.id,
              active: d.active,
              title: d.name,
              cells: [d.phone, d.email],
              values: {
                name: d.name,
                phone: d.phone ?? '',
                email: d.email ?? '',
              },
            }))}
          />
          <RecordList
            noun="truck"
            columns={TRUCK_COLUMNS}
            fields={TRUCK_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('trucks', id, body)}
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
            noun="trailer"
            columns={TRAILER_COLUMNS}
            fields={TRAILER_FIELDS}
            toBody={trailerBody}
            save={(id, body) => saveRecord('trailers', id, body)}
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
          <RecordList
            noun="site"
            columns={['Address']}
            fields={SITE_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('sites', id, body)}
            onSaved={load.reload}
            items={sites.map((s) => ({
              id: s.id,
              active: s.active,
              title: s.name,
              cells: [s.address],
              values: { name: s.name, address: s.address ?? '' },
            }))}
          />
        </div>
      )}
    </Loaded>
  );
}
