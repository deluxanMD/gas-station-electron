import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchSites } from '@/features/dispatch/api';
import { useLoad } from '@/features/dispatch/hooks';
import { Loaded } from '@/features/dispatch/load-state';
import type { Site } from '@/features/dispatch/types';
import { SiteDetails } from '@/features/site-onboarding/site-details';
import { SiteForm } from '@/features/site-onboarding/site-form';
import type { Editing, SiteScreenProps } from './types';

export function SiteScreen({ onExit }: SiteScreenProps): JSX.Element {
  const load = useLoad(fetchSites);
  const [editing, setEditing] = useState<Editing>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Site | null>(null);

  const open = (next: Editing): void => {
    setEditing(next);
    setSaved(null);
    setViewing(null);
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <button
                key={site.id}
                type="button"
                onClick={() => setViewing(site)}
                className="group rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Card className="h-full transition-all group-hover:shadow-md group-active:scale-[0.98]">
                  <CardHeader>
                    <CardTitle className="text-xl font-semibold">
                      {site.name}
                      {site.active ? '' : ' (inactive)'}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </button>
            ))}
          </div>
        )}
      </Loaded>
      <SiteDetails
        site={viewing}
        onClose={() => setViewing(null)}
        onEdit={(site) => open({ site })}
      />
    </div>
  );
}
