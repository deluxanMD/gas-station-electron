import { z } from 'zod';
import { FuelProduct } from '@/features/dispatch/constants';
import { MAX_TANK_LITRES, MAX_TANKS_PER_SITE } from './constants';

// The boxes hold text; what is sent is numbers.
const wholeNumber = (
  message: string,
): z.ZodPipe<z.ZodString, z.ZodTransform<number, string>> =>
  z.string().trim().regex(/^\d+$/, message).transform(Number);

const litres = wholeNumber('Enter whole litres').pipe(
  z.number().max(MAX_TANK_LITRES, `At most ${MAX_TANK_LITRES} litres`),
);

const tankSchema = z
  .object({
    tankNumber: wholeNumber('Enter a tank number').pipe(
      z.number().min(1, 'From 1 to 99').max(99, 'From 1 to 99'),
    ),
    product: z.enum(FuelProduct),
    capacityLitres: litres.pipe(z.number().min(1, 'Enter the capacity')),
    // Left empty, the server takes 90% of the capacity.
    safeFillLitres: z
      .string()
      .trim()
      .regex(/^\d*$/, 'Enter whole litres')
      .transform((value) => (value === '' ? undefined : Number(value))),
    bufferLitres: litres,
  })
  .superRefine((tank, ctx) => {
    // Without a usable capacity there is nothing to compare with; its own box says what is wrong.
    if (!(Number(tank.capacityLitres) >= 1)) return;

    const safeFill =
      tank.safeFillLitres ?? Math.floor(tank.capacityLitres * 0.9);
    if (safeFill < 1 || safeFill > tank.capacityLitres) {
      ctx.addIssue({
        code: 'custom',
        path: ['safeFillLitres'],
        message: 'From 1 litre up to the capacity',
      });
    } else if (tank.bufferLitres >= safeFill) {
      ctx.addIssue({
        code: 'custom',
        path: ['bufferLitres'],
        message: 'Must be less than the safe fill',
      });
    }
  });

export const siteSchema = z.object({
  name: z.string().trim().min(1, 'Site name is required').max(100),
  address: z.string().trim().max(200),
  tanks: z
    .array(tankSchema)
    .min(1, 'Add at least one tank')
    .max(MAX_TANKS_PER_SITE)
    .superRefine((tanks, ctx) => {
      for (const [index, tank] of tanks.entries()) {
        if (tanks.findIndex((t) => t.tankNumber === tank.tankNumber) < index) {
          ctx.addIssue({
            code: 'custom',
            path: [index, 'tankNumber'],
            message: 'This number is already used',
          });
        }
      }
    }),
});
