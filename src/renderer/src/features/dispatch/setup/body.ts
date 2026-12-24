import type { RecordValues } from '@/features/dispatch/record-form/types';
import { MAX_COMPARTMENTS } from './constants';

export const plainBody = (values: RecordValues): object => values;

export function trailerBody(values: RecordValues): object | string {
  const sizes = values.compartmentLitres
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number);
  return sizes.length === 0 ||
    sizes.length > MAX_COMPARTMENTS ||
    sizes.some((n) => !Number.isInteger(n) || n <= 0)
    ? `Enter 1 to ${MAX_COMPARTMENTS} whole numbers of litres, separated by commas.`
    : { ...values, compartmentLitres: sizes };
}
