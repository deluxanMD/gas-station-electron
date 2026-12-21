import type { JSX } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDeviceKind } from '@/features/device-setup/hooks';

// Says what this computer is. It is set up once, from the home screen, and not changed here.
export function TillSetting(): JSX.Element {
  const { kind, tillNumber } = useDeviceKind();

  return (
    <Card>
      <CardHeader>
        <CardTitle>This computer</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {kind === 'till' ? (
          <p>
            This computer is <strong>Till {tillNumber}</strong>. Cashiers who
            sign in here work this till.
          </p>
        ) : null}
        {kind === 'office' ? (
          <p>
            This computer is <strong>not a till</strong>. Cashiers cannot start
            a shift on it.
          </p>
        ) : null}
        {kind === null ? (
          <p>
            This computer has not been set up yet. Go back to home to set it up.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
