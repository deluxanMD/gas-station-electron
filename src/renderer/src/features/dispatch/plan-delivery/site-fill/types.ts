import type { SiteForecast, SiteTank } from '@/features/dispatch/types';
import type { LoadDraft } from '../types';

export interface SiteFillProps {
  forecast: SiteForecast;
  // As the admin set the site up.
  tanks: SiteTank[];
  load: LoadDraft;
  loads: LoadDraft[];
  capacities: number[];
  forecasts: SiteForecast[];
  onSave: (load: LoadDraft) => void;
  onClose: () => void;
}
