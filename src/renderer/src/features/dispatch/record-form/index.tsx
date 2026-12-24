import { useState, type FormEvent, type JSX } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/features/dispatch/hooks';
import type { RecordItem, RecordListProps, RecordValues } from './types';

// One list with its add/edit form. Records are switched off, never deleted: past trips name them.
export function RecordList({
  noun,
  fields,
  items,
  toBody,
  save,
  onSaved,
}: RecordListProps): JSX.Element {
  const [editing, setEditing] = useState<number | null>(null);
  const [values, setValues] = useState<RecordValues>({});
  const [problem, setProblem] = useState<string | null>(null);
  const action = useAction();

  const reset = (): void => {
    setEditing(null);
    setValues({});
    setProblem(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const missing = fields.find((f) => f.required && !values[f.name]?.trim());
    const body = missing ? `Enter the ${missing.label}.` : toBody(values);
    if (typeof body === 'string') {
      setProblem(body);
      return;
    }
    setProblem(null);
    const active = items.find((i) => i.id === editing)?.active ?? true;
    if (!(await action.run(() => save(editing, { ...body, active })))) {
      return;
    }

    reset();
    onSaved();
  };

  const toggle = async (item: RecordItem): Promise<void> => {
    const body = toBody(item.values);
    if (typeof body === 'string') return;
    if (
      await action.run(() => save(item.id, { ...body, active: !item.active }))
    )
      onSaved();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="capitalize">{noun}s</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
            >
              <span className={item.active ? '' : 'text-muted-foreground'}>
                <span className="font-medium">{item.title}</span> {item.detail}
                {item.active ? '' : ' (inactive)'}
              </span>
              <span className="flex gap-2">
                <Button
                  variant="outline"
                  aria-label={`Edit ${item.title}`}
                  onClick={() => {
                    setEditing(item.id);
                    setValues(item.values);
                    setProblem(null);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  disabled={action.busy}
                  aria-label={`${item.active ? 'Deactivate' : 'Activate'} ${item.title}`}
                  onClick={() => void toggle(item)}
                >
                  {item.active ? 'Deactivate' : 'Activate'}
                </Button>
              </span>
            </li>
          ))}
        </ul>
        <form
          aria-label={`${editing === null ? 'Add' : 'Edit'} ${noun}`}
          onSubmit={(e) => void submit(e)}
          noValidate
          className="grid items-end gap-3 sm:grid-cols-2"
        >
          {fields.map((field) => (
            <div key={field.name} className="flex flex-col gap-1.5">
              <Label htmlFor={`${noun}-${field.name}`}>{field.label}</Label>
              <Input
                id={`${noun}-${field.name}`}
                type={field.type ?? 'text'}
                placeholder={field.placeholder}
                value={values[field.name] ?? ''}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [field.name]: e.target.value }))
                }
              />
            </div>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={action.busy}>
              {editing === null ? `Add ${noun}` : `Save ${noun}`}
            </Button>
            {editing === null ? null : (
              <Button type="button" variant="outline" onClick={reset}>
                Cancel
              </Button>
            )}
          </div>
        </form>
        {problem || action.error ? (
          <p role="alert" className="text-sm text-destructive">
            {problem ?? action.error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
