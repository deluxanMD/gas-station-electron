import type { LottoInputRow } from '@/features/daily-shift/manager-shift/types';
import type { LottoReportsValues, LottoSection } from './types';

// Slip names the API stores a report under.
export const LOTTO_SLIP_TYPE = {
  previousDay: 'PREVIOUS_DAY',
  fullDay: 'FULL_DAY',
  dayEnd: 'DAY_END',
} as const;

// Longest period given full-day columns; more is taken as a mistyped date.
export const MAX_FULL_DAYS = 31;

// Rows in sketch order. `input` rows are typed from the slips; `subtotal` rows
// are calculated (see calculateColumn in calculate.ts).
export const LOTTO_SECTIONS: readonly LottoSection[] = [
  {
    title: 'On-Line Products',
    rows: [
      { kind: 'input', key: 'onlineNetSales', label: 'Net Sales' },
      { kind: 'input', key: 'onlineCashRedem', label: 'Cash Redem' },
      { kind: 'subtotal', key: 'netOnline', label: 'Net On-Line' },
    ],
  },
  {
    title: 'Sports',
    rows: [
      { kind: 'input', key: 'sportsProline', label: 'Proline' },
      { kind: 'input', key: 'sportsPools', label: 'Pools' },
      { kind: 'input', key: 'sportsVoids', label: 'Voids' },
      { kind: 'input', key: 'sportsCashRedem', label: 'Cash Redem' },
      { kind: 'subtotal', key: 'netSports', label: 'Net Sports' },
    ],
  },
  {
    title: 'Instant Products',
    rows: [{ kind: 'input', key: 'instantCashRedem', label: 'Cash Redem' }],
  },
  {
    title: 'Gift Card Sales',
    rows: [
      { kind: 'input', key: 'giftSales', label: 'Sales' },
      { kind: 'input', key: 'giftVoids', label: 'Voids' },
      { kind: 'input', key: 'giftCashOut', label: 'CashOut' },
      { kind: 'subtotal', key: 'netGiftCard', label: 'Net Gift Card' },
    ],
  },
  {
    title: 'Promotions',
    rows: [
      { kind: 'input', key: 'decliningBalance', label: 'Declining Balance' },
      { kind: 'input', key: 'declinedOffer', label: 'Declined Offer' },
      {
        kind: 'input',
        key: 'netPromotion',
        label: 'Net Promotion',
        bold: true,
      },
    ],
  },
  {
    title: 'Free Tickets',
    rows: [
      { kind: 'input', key: 'freeOnline', label: 'On-Line' },
      { kind: 'input', key: 'freeInstant', label: 'Instant' },
      {
        kind: 'subtotal',
        key: 'totalFreeTickets',
        label: 'Total Free Tickets',
      },
    ],
  },
  {
    title: 'Terminal',
    rows: [{ kind: 'subtotal', key: 'netTerminal', label: 'Net Terminal' }],
  },
  {
    title: 'Activations',
    rows: [{ kind: 'input', key: 'activations', label: 'Activations' }],
  },
];

export const LOTTO_INPUT_ROWS: readonly LottoInputRow[] =
  LOTTO_SECTIONS.flatMap(({ rows }) =>
    rows.flatMap((row) => (row.kind === 'input' ? [row.key] : [])),
  );

const EMPTY_ROW = { dayEnd: '', days: {} };

export const EMPTY_LOTTO_REPORTS: LottoReportsValues = {
  dayEndAt: '',
  rows: {
    onlineNetSales: EMPTY_ROW,
    onlineCashRedem: EMPTY_ROW,
    sportsProline: EMPTY_ROW,
    sportsPools: EMPTY_ROW,
    sportsVoids: EMPTY_ROW,
    sportsCashRedem: EMPTY_ROW,
    instantCashRedem: EMPTY_ROW,
    giftSales: EMPTY_ROW,
    giftVoids: EMPTY_ROW,
    giftCashOut: EMPTY_ROW,
    decliningBalance: EMPTY_ROW,
    declinedOffer: EMPTY_ROW,
    netPromotion: EMPTY_ROW,
    freeOnline: EMPTY_ROW,
    freeInstant: EMPTY_ROW,
    activations: EMPTY_ROW,
  },
};
