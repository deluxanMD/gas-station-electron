import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchSites } from '@/features/dispatch/api';
import { PRODUCT_LABELS } from '@/features/dispatch/constants';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import { SiteForm } from '@/features/site-onboarding/site-form';
import type { Editing, SiteScreenProps } from './types';

export function SiteScreen({ onExit }: SiteScreenProps): JSX.Element {
  const load = useLoad(fetchSites);
  const [editing, setEditing] = useState<Editing>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const open = (next: Editing): void => {
    setEditing(next);
    setSaved(null);
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <section className="flex items-center justify-between rounded-xl bg-sidebar px-8 py-6 text-sidebar-foreground">
        <h1 className="text-2xl font-light">Sites</h1>
        <Button variant="secondary" onClick={onExit}>
          Back to home
        </Button>
      </section>
      {saved ? (
        <p role="status" className="text-sm text-success">
          {saved} was saved.
        </p>
      ) : null}
      {editing ? (
        <SiteForm
          key={editing.site?.id ?? 'new'}
          site={editing.site}
          onCancel={() => open(null)}
          onSaved={(name) => {
            setEditing(null);
            setSaved(name);
            load.reload();
          }}
        />
      ) : (
        <Button className="self-start" onClick={() => open({ site: null })}>
          Add site
        </Button>
      )}
      <Loaded load={load}>
        {(sites) => (
          <div className="grid gap-4 lg:grid-cols-2">
            {sites.map((site) => (
              <Card key={site.id}>
                <CardHeader>
                  <CardTitle>
                    {site.name}
                    {site.active ? '' : ' (inactive)'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {site.address ? <p>{site.address}</p> : null}
                  {site.tanks.length === 0 ? (
                    <p className="text-muted-foreground">No tanks yet.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {site.tanks.map((tank) => (
                        <li key={tank.tankNumber} className="py-1.5">
                          Tank {tank.tankNumber} ·{' '}
                          {PRODUCT_LABELS[tank.product]} · capacity{' '}
                          {tank.capacityLitres.toLocaleString()} L · safe fill{' '}
                          {tank.safeFillLitres.toLocaleString()} L · buffer{' '}
                          {tank.bufferLitres.toLocaleString()} L
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button
                    variant="outline"
                    aria-label={`Edit ${site.name}`}
                    onClick={() => open({ site })}
                  >
                    Edit
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </Loaded>
    </div>
  );
}
