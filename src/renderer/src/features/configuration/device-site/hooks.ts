import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { cachedRead } from '@/lib/cached-read';
import type { SiteChoice } from './types';

export function useDeviceSite(): {
  sites: SiteChoice[];
  siteId: string;
  choose: (siteId: string) => void;
  error: string | null;
} {
  const [sites, setSites] = useState<SiteChoice[]>([]);
  const [siteId, setSiteId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const device = window.api?.device;
    if (!device) return;
    let cancelled = false;
    void Promise.all([
      cachedRead('sites', async () => {
        const body = await apiRequest<{ data: SiteChoice[] }>('sites');
        return body.data;
      }),
      device.getSite(),
    ])
      .then(([found, mine]) => {
        if (cancelled) return;
        setSites(found);
        setSiteId(mine === null ? '' : String(mine));
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load the sites.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const choose = (next: string): void => {
    if (!next) return;
    setError(null);
    window.api.device
      .setSite(Number(next))
      .then(() => setSiteId(next))
      .catch(() => setError('Unable to save the site.'));
  };

  return { sites, siteId, choose, error };
}
