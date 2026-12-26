import type { SpotDipValues } from '@/features/dip-request/types';

export const EMPTY_SPOT_DIP: SpotDipValues = {
  regularTcVolume: '',
  regularUllage90: '',
  premiumTcVolume: '',
  premiumUllage90: '',
  dieselTcVolume: '',
  dieselUllage90: '',
};

export const SPOT_DIP_ROWS = [
  { product: 'REG', volume: 'regularTcVolume', ullage: 'regularUllage90' },
  { product: 'PREM', volume: 'premiumTcVolume', ullage: 'premiumUllage90' },
  { product: 'DIESEL', volume: 'dieselTcVolume', ullage: 'dieselUllage90' },
] as const;

// How often the home screen asks whether dispatch wants a dip.
export const POLL_MS = 60_000;
