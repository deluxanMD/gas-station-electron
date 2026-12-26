import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { saveRecord } from '@/features/dispatch/api';
import type { Site } from '@/features/dispatch/types';
import { DEFAULT_TANKS, EMPTY_TANK } from './constants';
import { siteSchema } from './schema';
import type {
  SiteFields,
  SiteValues,
  UseSiteFormOptions,
  UseSiteFormReturn,
} from './types';

const fieldsOf = (site: Site | null): SiteFields => ({
  name: site?.name ?? '',
  address: site?.address ?? '',
  tanks: site?.tanks.length
    ? site.tanks.map((tank) => ({
        tankNumber: String(tank.tankNumber),
        product: tank.product,
        capacityLitres: String(tank.capacityLitres),
        safeFillLitres: String(tank.safeFillLitres),
        bufferLitres: String(tank.bufferLitres),
      }))
    : DEFAULT_TANKS,
});

export function useSiteForm({
  site,
  onSaved,
}: UseSiteFormOptions): UseSiteFormReturn {
  const form = useForm<SiteFields, unknown, SiteValues>({
    resolver: zodResolver(siteSchema),
    defaultValues: fieldsOf(site),
  });
  const tanks = useFieldArray({ control: form.control, name: 'tanks' });

  const addTank = (): void => {
    const used = form.getValues('tanks').map((t) => Number(t.tankNumber) || 0);
    tanks.append({
      ...EMPTY_TANK,
      tankNumber: String(Math.max(0, ...used) + 1),
    });
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await saveRecord('sites', site?.id ?? null, {
        ...values,
        active: site?.active ?? true,
      });
      onSaved(values.name);
    } catch (error) {
      form.setError('root', {
        message:
          error instanceof Error ? error.message : 'The site was not saved.',
      });
    }
  });

  return { form, tanks, addTank, handleSubmit };
}
