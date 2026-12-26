import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TankTable } from '@/features/site-onboarding/tank-table';
import type { SiteDetailsProps } from './types';

export function SiteDetails({
  site,
  onClose,
  onEdit,
}: SiteDetailsProps): JSX.Element {
  return (
    <Dialog open={site !== null} onOpenChange={(open) => !open && onClose()}>
      {site ? (
        <DialogContent className="rounded-xl bg-card text-card-foreground sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{site.name}</DialogTitle>
            <DialogDescription>
              {site.address || 'No address yet.'}
            </DialogDescription>
          </DialogHeader>
          {site.tanks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tanks yet.</p>
          ) : (
            <TankTable tanks={site.tanks} />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => onEdit(site)}>
              Edit
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
