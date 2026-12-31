import type { RecordField } from '@/features/dispatch/record-form/types';

export const DRIVER_FIELDS: RecordField[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'email', label: 'Email', type: 'email' },
];

export const TRUCK_FIELDS: RecordField[] = [
  { name: 'unitNumber', label: 'Unit number', required: true },
  { name: 'plate', label: 'Plate' },
];

export const TRAILER_FIELDS: RecordField[] = [
  ...TRUCK_FIELDS,
  {
    name: 'compartmentLitres',
    label: 'Compartment sizes in litres, in order',
    type: 'litres',
    required: true,
    placeholder: 'Type a size, e.g. 12000',
  },
];

export const TRUCK_COLUMNS = ['Plate'];
export const TRAILER_COLUMNS = ['Plate', 'Compartments'];

export const SITE_FIELDS: RecordField[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'address', label: 'Address' },
];

export const MAX_COMPARTMENTS = 8;
