import { useState, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Chip } from './chip';
import { litresLabel } from './litres';

const split = (value: string): string[] =>
  value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

// Litre sizes entered one at a time. The value stays a comma-separated string, in compartment order.
export function ChipInput({
  id,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}): JSX.Element {
  const [draft, setDraft] = useState('');
  const chips = split(value);

  const add = (sizes: string[]): void => {
    const added = sizes.filter(Boolean);
    if (added.length > 0) onChange([...chips, ...added].join(', '));
  };
  const commit = (): void => {
    add([draft]);
    setDraft('');
  };
  // A comma ends a size, so a pasted list becomes several chips.
  const type = (text: string): void => {
    const parts = text.split(',').map((part) => part.replaceAll(/\D/g, ''));
    setDraft(parts.pop() ?? '');
    add(parts);
  };

  return (
    <div className="flex flex-col gap-2">
      {chips.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {chips.map((size, index) => (
            // Two compartments may hold the same, so the position is what tells them apart.
            <li key={`${index}-${size}`}>
              <Chip
                label={litresLabel(size)}
                onRemove={() =>
                  onChange(chips.filter((_, i) => i !== index).join(', '))
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          id={id}
          inputMode="numeric"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => type(e.target.value)}
          // So a size still in the box is not lost when the form is saved.
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            commit();
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={!draft}
          // Keeps the box focused, so adding does not move the button from under the pointer.
          onMouseDown={(e) => e.preventDefault()}
          onClick={commit}
        >
          Add size
        </Button>
      </div>
    </div>
  );
}
