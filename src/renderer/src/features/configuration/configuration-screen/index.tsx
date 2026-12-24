import type { JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useScratchBillSettings } from './hooks';
import { DeviceSiteCard } from '@/features/configuration/device-site';
import type { ConfigurationScreenProps } from './types';

export function ConfigurationScreen({
  onExit,
}: ConfigurationScreenProps): JSX.Element {
  const { bills, visible, toggle, showAll, notice } = useScratchBillSettings();

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-light">Configuration</h1>
        <Button variant="outline" onClick={onExit}>
          Back to home
        </Button>
      </div>
      <DeviceSiteCard />
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Instant Scratch Tickets
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose the bills shown in the Instant Scratch Tickets step. Hidden
            bills are saved as zero. Changes apply at once on this computer.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset className="grid grid-cols-3 gap-3">
            <legend className="sr-only">Visible bills</legend>
            {bills.map((bill) => (
              <label
                key={bill}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={visible.includes(bill)}
                  onChange={() => toggle(bill)}
                />
                <span className="font-medium">${bill}</span>
              </label>
            ))}
          </fieldset>
          {notice ? (
            <p role="alert" className="text-sm text-destructive">
              {notice}
            </p>
          ) : null}
          <Button variant="outline" onClick={showAll}>
            Show all bills
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
