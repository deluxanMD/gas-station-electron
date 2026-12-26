import type { JSX } from 'react';
import { Chip } from './chip';
import { litresLabel, totalLitres } from './litres';

export function LitreChips({ sizes }: { sizes: number[] }): JSX.Element {
  return (
    <div className="min-w-44 space-y-1">
      <div className="flex flex-wrap gap-1">
        {sizes.map((size, index) => (
          <Chip key={`${index}-${size}`} label={litresLabel(String(size))} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Total {totalLitres(sizes)}
      </p>
    </div>
  );
}
