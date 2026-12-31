export const litresLabel = (size: string): string =>
  `${Number(size).toLocaleString('en-CA')} L`;

export const totalLitres = (sizes: number[]): string =>
  litresLabel(String(sizes.reduce((sum, size) => sum + size, 0)));
