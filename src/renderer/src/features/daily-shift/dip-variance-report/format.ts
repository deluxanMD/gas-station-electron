const litres = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const percent = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const NOTHING = '—';

export function formatLitres(value: number | null): string {
  return value === null ? NOTHING : litres.format(value);
}

export function formatPercent(value: number | null): string {
  return value === null ? NOTHING : `${percent.format(value)}%`;
}
