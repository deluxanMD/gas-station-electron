import type { Site } from '@/features/dispatch/types';

export interface SiteDetailsProps {
  // Null when no site is open.
  site: Site | null;
  onClose: () => void;
  onEdit: (site: Site) => void;
}
