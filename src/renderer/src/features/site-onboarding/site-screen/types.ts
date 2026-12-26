import type { Site } from '@/features/dispatch/types';

export interface SiteScreenProps {
  onExit: () => void;
}

export type Editing = { site: Site | null } | null;
