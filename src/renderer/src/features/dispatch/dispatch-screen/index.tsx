import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Dashboard } from '@/features/dispatch/dashboard';
import { Equipment } from '@/features/dispatch/equipment';
import { PlanDelivery } from '@/features/dispatch/plan-delivery';
import { RequestDip } from '@/features/dispatch/request-dip';
import { Setup } from '@/features/dispatch/setup';
import { Trips } from '@/features/dispatch/trips';
import { DISPATCH_TABS } from './constants';
import type { DispatchScreenProps, DispatchTabId } from './types';

export function DispatchScreen({ onExit }: DispatchScreenProps): JSX.Element {
  const [tab, setTab] = useState<DispatchTabId>('dashboard');

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-sidebar px-8 py-6 text-sidebar-foreground">
        <h1 className="text-2xl font-light">Dispatch</h1>
        <Button variant="secondary" onClick={onExit}>
          Back to home
        </Button>
      </section>
      <nav aria-label="Dispatch" className="flex flex-wrap gap-2">
        {DISPATCH_TABS.map(({ id, title }) => (
          <Button
            key={id}
            variant={tab === id ? 'default' : 'outline'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            {title}
          </Button>
        ))}
      </nav>
      {tab === 'dashboard' ? <Dashboard /> : null}
      {tab === 'plan' ? (
        <PlanDelivery onPlanned={() => setTab('trips')} />
      ) : null}
      {tab === 'trips' ? <Trips /> : null}
      {tab === 'request-dip' ? <RequestDip /> : null}
      {tab === 'equipment' ? <Equipment /> : null}
      {tab === 'setup' ? <Setup /> : null}
    </div>
  );
}
