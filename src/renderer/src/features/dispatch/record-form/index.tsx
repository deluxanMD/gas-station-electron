import { useState, type FormEvent, type JSX } from 'react';
import { Pencil, Power, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAction } from '@/features/dispatch/hooks';
import { ChipInput } from './chip-input';
import { DeleteButton } from './delete-button';
import type { RecordItem, RecordListProps, RecordValues } from './types';

// One list with its add/edit form. Records are switched off rather than deleted, since past trips name them;
// where `remove` is given, one that was entered by mistake can be deleted after a second click.
export function RecordList({
  noun,
  fields,
  columns,
  items,
  toBody,
  save,
  onSaved,
  remove,
  split,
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

  const destroy = async (item: RecordItem): Promise<void> => {
    if (!remove) return;
    const deleted = await action.run(() => remove(item.id));
    if (!deleted) return;
    if (editing === item.id) reset();
    onSaved();
  };

  const list = (
    <>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No {noun}s yet.</p>
      ) : (
        <Table aria-label={`${noun}s`}>
          <TableHeader>
            <TableRow>
              <TableHead>{fields[0].label}</TableHead>
              {columns.map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow
                key={item.id}
                className={item.active ? '' : 'text-muted-foreground'}
              >
                <TableCell className="font-medium">{item.title}</TableCell>
                {columns.map((column, index) => (
                  <TableCell key={column}>{item.cells[index] || '—'}</TableCell>
                ))}
                <TableCell>{item.active ? 'Active' : 'Inactive'}</TableCell>
                <TableCell>
                  <span className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Edit ${item.title}`}
                      title="Edit"
                      onClick={() => {
                        setEditing(item.id);
                        setValues(item.values);
                        setProblem(null);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={action.busy}
                      aria-label={`${item.active ? 'Deactivate' : 'Activate'} ${item.title}`}
                      title={item.active ? 'Deactivate' : 'Activate'}
                      onClick={() => void toggle(item)}
                    >
                      {item.active ? <PowerOff /> : <Power />}
                    </Button>
                    {remove ? (
                      <DeleteButton
                        title={item.title}
                        busy={action.busy}
                        onDelete={() => destroy(item)}
                      />
                    ) : null}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
  const editor = (
    <>
      <form
        aria-label={`${editing === null ? 'Add' : 'Edit'} ${noun}`}
        onSubmit={(e) => void submit(e)}
        noValidate
        className="grid flex-1 content-between items-end gap-3 sm:grid-cols-2"
      >
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-1.5">
            <Label htmlFor={`${noun}-${field.name}`}>{field.label}</Label>
            {field.type === 'litres' ? (
              <ChipInput
                // Editing another record starts with an empty box.
                key={editing ?? 'new'}
                id={`${noun}-${field.name}`}
                placeholder={field.placeholder}
                value={values[field.name] ?? ''}
                onChange={(value) =>
                  setValues((v) => ({ ...v, [field.name]: value }))
                }
              />
            ) : (
              <Input
                id={`${noun}-${field.name}`}
                type={field.type ?? 'text'}
                placeholder={field.placeholder}
                value={values[field.name] ?? ''}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [field.name]: e.target.value }))
                }
              />
            )}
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
    </>
  );

  if (split)
    return (
      <>
        <Card>
          <CardHeader>
            <CardTitle>
              {editing === null ? 'Add' : 'Edit'} {noun}
            </CardTitle>
          </CardHeader>
          {/* Fills the card, so the buttons of cards side by side line up along the bottom. */}
          <CardContent className="flex flex-1 flex-col gap-4">
            {editor}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="capitalize">{noun}s</CardTitle>
          </CardHeader>
          <CardContent>{list}</CardContent>
        </Card>
      </>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="capitalize">{noun}s</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {list}
        {editor}
      </CardContent>
    </Card>
  );
}
