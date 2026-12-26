const litres = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatLitres = (value: number | null): string =>
  value === null ? '—' : `${litres.format(value)} L`;

export const formatInstant = (iso: string | null): string =>
  iso === null ? '—' : dateTime.format(new Date(iso));

export const formatDays = (days: number | null): string =>
  days === null ? '—' : `${days.toFixed(1)} days`;

export const formatDuration = (minutes: number): string =>
  `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
