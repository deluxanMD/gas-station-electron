import type { JSX } from 'react';
import { X } from 'lucide-react';

export function Chip({
  label,
  onRemove,
}: {
  label: string;
  onRemove?: () => void;
}): JSX.Element {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground">
      {label}
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="rounded-full outline-none hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </span>
  );
}
