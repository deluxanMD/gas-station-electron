import type { Outage, Trailer, Truck } from '@/features/dispatch/types';

export interface EquipmentData {
  trucks: Truck[];
  trailers: Trailer[];
  outages: Outage[];
}

export interface EquipmentViewProps {
  data: EquipmentData;
  onChanged: () => void;
}
