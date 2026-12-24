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
import { plainBody, trailerBody } from './body';
import {
  DRIVER_FIELDS,
  SITE_FIELDS,
  TRAILER_FIELDS,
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
        <div className="max-w-3xl space-y-4">
          <RecordList
            noun="driver"
            fields={DRIVER_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('drivers', id, body)}
            onSaved={load.reload}
            items={drivers.map((d) => ({
              id: d.id,
              active: d.active,
              title: d.name,
              detail: [d.phone, d.email].filter(Boolean).join(' · '),
              values: {
                name: d.name,
                phone: d.phone ?? '',
                email: d.email ?? '',
              },
            }))}
          />
          <RecordList
            noun="truck"
            fields={TRUCK_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('trucks', id, body)}
            onSaved={load.reload}
            items={trucks.map((t) => ({
              id: t.id,
              active: t.active,
              title: t.unitNumber,
              detail: t.plate ?? '',
              values: { unitNumber: t.unitNumber, plate: t.plate ?? '' },
            }))}
          />
          <RecordList
            noun="trailer"
            fields={TRAILER_FIELDS}
            toBody={trailerBody}
            save={(id, body) => saveRecord('trailers', id, body)}
            onSaved={load.reload}
            items={trailers.map((t) => ({
              id: t.id,
              active: t.active,
              title: t.unitNumber,
              detail: `${t.compartmentLitres.join(' / ')} L`,
              values: {
                unitNumber: t.unitNumber,
                plate: t.plate ?? '',
                compartmentLitres: t.compartmentLitres.join(', '),
              },
            }))}
          />
          <RecordList
            noun="site"
            fields={SITE_FIELDS}
            toBody={plainBody}
            save={(id, body) => saveRecord('sites', id, body)}
            onSaved={load.reload}
            items={sites.map((s) => ({
              id: s.id,
              active: s.active,
              title: s.name,
              detail: s.address ?? '',
              values: { name: s.name, address: s.address ?? '' },
            }))}
          />
        </div>
      )}
    </Loaded>
  );
}
