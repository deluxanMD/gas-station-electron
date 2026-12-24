export interface DipRequest {
  id: number;
  siteId: number;
  siteName: string;
  requestedAt: string;
}

export interface SpotDipValues {
  regularTcVolume: string;
  regularUllage90: string;
  premiumTcVolume: string;
  premiumUllage90: string;
  dieselTcVolume: string;
  dieselUllage90: string;
}
