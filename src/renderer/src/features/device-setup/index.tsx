import { useState } from 'react';
import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { UseDeviceSetup } from './types';

// Shown once per computer, to a manager or supervisor, before anything else: a computer used at a till gets a
// till number for good, and one that is not (an office PC) never does, so cashiers cannot start a shift on it.
export function DeviceSetup({ setup }: { setup: UseDeviceSetup }): JSX.Element {
  const [confirming, setConfirming] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Set up this computer</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Is this computer used by cashiers at a till? This is asked once and
          cannot be changed afterwards.
        </p>
        {confirming ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              This computer will be given the next free till number and keep it.
              Only do this on a computer that stays at a till.
            </p>
            <div className="flex gap-2">
              <Button disabled={setup.busy} onClick={setup.setUpAsTill}>
                Confirm: set up as a till
              </Button>
              <Button
                variant="outline"
                disabled={setup.busy}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => setConfirming(true)}>
              This is a till computer
            </Button>
            <Button
              variant="outline"
              disabled={setup.busy}
              onClick={setup.setUpAsOffice}
            >
              This is not a till computer
            </Button>
          </div>
        )}
        {setup.error ? (
          <p role="alert" className="text-sm text-destructive">
            {setup.error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
