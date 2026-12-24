import type { JSX, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { UseLoad } from './types';

export function Loaded<T>({
  load,
  children,
}: {
  load: UseLoad<T>;
  children: (data: T) => ReactNode;
}): JSX.Element {
  const { state, reload } = load;
  if (state.status === 'loading')
    return <p className="text-muted-foreground">Loading…</p>;
  if (state.status === 'error')
    return (
      <div role="alert" className="flex items-center gap-3 text-destructive">
        <p>{state.message}</p>
        <Button variant="outline" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  return <>{children(state.data)}</>;
}
