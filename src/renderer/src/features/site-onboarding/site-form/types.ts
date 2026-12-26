import type { UseFieldArrayReturn, UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type { Site } from '@/features/dispatch/types';
import type { siteSchema } from './schema';

// What the boxes hold, and what is sent once it has been checked.
export type SiteFields = z.input<typeof siteSchema>;
export type SiteValues = z.output<typeof siteSchema>;
export type TankFields = SiteFields['tanks'][number];

export interface SiteFormProps {
  // Null when adding a new site.
  site: Site | null;
  onSaved: (name: string) => void;
  onCancel: () => void;
}

export type UseSiteFormOptions = Pick<SiteFormProps, 'site' | 'onSaved'>;

export interface UseSiteFormReturn {
  form: UseFormReturn<SiteFields, unknown, SiteValues>;
  tanks: UseFieldArrayReturn<SiteFields, 'tanks'>;
  addTank: () => void;
  handleSubmit: ReturnType<
    UseFormReturn<SiteFields, unknown, SiteValues>['handleSubmit']
  >;
}
