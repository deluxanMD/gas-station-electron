import { describe, expect, it } from 'vitest';
import { siteSchema } from './schema';

const tank = {
  tankNumber: '1',
  product: 'REGULAR',
  capacityLitres: '50000',
  safeFillLitres: '',
  bufferLitres: '5000',
};
const site = (...tanks: object[]): object => ({
  name: 'King St',
  address: '',
  tanks,
});

describe('siteSchema', () => {
  it('turns the boxes into numbers and leaves safe fill to the server', () => {
    expect(siteSchema.parse(site(tank)).tanks[0]).toEqual({
      tankNumber: 1,
      product: 'REGULAR',
      capacityLitres: 50_000,
      safeFillLitres: undefined,
      bufferLitres: 5000,
    });
  });

  it('blames only the capacity box when the capacity is empty', () => {
    const result = siteSchema.safeParse(site({ ...tank, capacityLitres: '' }));

    expect(result.error?.issues.map((issue) => issue.path.at(-1))).toEqual([
      'capacityLitres',
    ]);
  });

  it.each([
    ['no tanks', site()],
    ['a repeated tank number', site(tank, tank)],
    ['an empty capacity', site({ ...tank, capacityLitres: '' })],
    ['safe fill over capacity', site({ ...tank, safeFillLitres: '60000' })],
    [
      'a buffer at the default safe fill',
      site({ ...tank, bufferLitres: '45000' }),
    ],
    ['part of a litre', site({ ...tank, bufferLitres: '1.5' })],
  ])('rejects %s', (_, input) => {
    expect(siteSchema.safeParse(input).success).toBe(false);
  });
});
