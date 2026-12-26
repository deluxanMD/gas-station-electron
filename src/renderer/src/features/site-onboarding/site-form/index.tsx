import type { JSX } from 'react';
import { Controller } from 'react-hook-form';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { MAX_TANKS_PER_SITE, PRODUCT_OPTIONS } from './constants';
import { useSiteForm } from './hooks';
import type { SiteFields, SiteFormProps } from './types';

export function SiteForm({
  site,
  onSaved,
  onCancel,
}: SiteFormProps): JSX.Element {
  const { form, tanks, addTank, handleSubmit } = useSiteForm({ site, onSaved });
  const title = site ? `Edit ${site.name}` : 'New site';

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            aria-label={title}
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-4"
          >
            <div className="grid items-start gap-3 sm:grid-cols-2">
              <TextField<SiteFields> name="name" label="Site name" />
              <TextField<SiteFields> name="address" label="Address" />
            </div>
            {tanks.fields.map((field, index) => (
              <fieldset
                key={field.id}
                className="grid items-start gap-3 rounded-lg border border-border p-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <legend className="px-1 text-sm font-medium">
                  Tank {index + 1}
                </legend>
                <TextField<SiteFields>
                  name={`tanks.${index}.tankNumber`}
                  label="Tank number"
                  inputMode="numeric"
                />
                <Controller
                  control={form.control}
                  name={`tanks.${index}.product`}
                  render={({ field: product }) => (
                    <SelectField
                      label="Fuel"
                      value={product.value}
                      onValueChange={product.onChange}
                      options={PRODUCT_OPTIONS}
                    />
                  )}
                />
                <TextField<SiteFields>
                  name={`tanks.${index}.capacityLitres`}
                  label="Capacity (L)"
                  inputMode="numeric"
                />
                <TextField<SiteFields>
                  name={`tanks.${index}.safeFillLitres`}
                  label="Safe fill (L)"
                  placeholder="90% of capacity"
                  inputMode="numeric"
                />
                <TextField<SiteFields>
                  name={`tanks.${index}.bufferLitres`}
                  label="Buffer volume (L)"
                  inputMode="numeric"
                />
                {tanks.fields.length > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-self-start sm:col-span-2 lg:col-span-5"
                    onClick={() => tanks.remove(index)}
                  >
                    Remove tank {index + 1}
                  </Button>
                ) : null}
              </fieldset>
            ))}
            {form.formState.errors.root ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={tanks.fields.length >= MAX_TANKS_PER_SITE}
                onClick={addTank}
              >
                Add tank
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Save site
              </Button>
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
