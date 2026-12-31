import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { fetchDrivers, saveRecord } from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import { RecordList } from '@/features/dispatch/record-form';
import { plainBody } from '@/features/dispatch/setup/body';
import { DRIVER_FIELDS } from '@/features/dispatch/setup/constants';
import type { DriversScreenProps } from './types';

export function DriversScreen({ onExit }: DriversScreenProps): JSX.Element {
  const load = useLoad(fetchDrivers);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-sidebar px-8 py-6 text-sidebar-foreground">
        <h1 className="text-2xl font-light">Drivers</h1>
        <Button variant="secondary" onClick={onExit}>
          Back to home
        </Button>
      </section>
      <Loaded load={load}>
        {(drivers) => (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <RecordList
              split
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
          </div>
        )}
      </Loaded>
    </div>
  );
}
