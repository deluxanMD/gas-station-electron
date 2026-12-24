// Values match the API's.
export enum FuelProduct {
  Regular = 'REGULAR',
  Premium = 'PREMIUM',
  Diesel = 'DIESEL',
}

export enum TripStatus {
  Planned = 'PLANNED',
  InProgress = 'IN_PROGRESS',
  Completed = 'COMPLETED',
  Cancelled = 'CANCELLED',
}

export enum EquipmentType {
  Truck = 'TRUCK',
  Trailer = 'TRAILER',
}

export const PRODUCT_LABELS: Record<FuelProduct, string> = {
  [FuelProduct.Regular]: 'REG',
  [FuelProduct.Premium]: 'PREM',
  [FuelProduct.Diesel]: 'DIESEL',
};

export const STATUS_LABELS: Record<TripStatus, string> = {
  [TripStatus.Planned]: 'Planned',
  [TripStatus.InProgress]: 'On the road',
  [TripStatus.Completed]: 'Completed',
  [TripStatus.Cancelled]: 'Cancelled',
};
