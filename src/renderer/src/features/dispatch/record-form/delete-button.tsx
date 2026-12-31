import { useState, type JSX } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Deleting cannot be undone, so it takes a second click.
export function DeleteButton({
  title,
  busy,
  onDelete,
}: {
  title: string;
  busy: boolean;
  onDelete: () => Promise<void>;
}): JSX.Element {
  const [confirming, setConfirming] = useState(false);

  if (!confirming)
    return (
      <Button
        variant="outline"
        size="icon"
        title="Delete"
        aria-label={`Delete ${title}`}
        onClick={() => setConfirming(true)}
      >
        <Trash2 />
      </Button>
    );

  return (
    <>
      <Button
        variant="destructive"
        disabled={busy}
        size="icon"
        title="Confirm delete"
        aria-label={`Confirm delete ${title}`}
        onClick={() => void onDelete().finally(() => setConfirming(false))}
      >
        <Check />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Keep"
        aria-label={`Keep ${title}`}
        onClick={() => setConfirming(false)}
      >
        <X />
      </Button>
    </>
  );
}
