import type { Trailer, Truck } from '@/features/dispatch/types';

export interface FleetScreenProps {
  onExit: () => void;
}

export interface Fleet {
  trucks: Truck[];
  trailers: Trailer[];
}
