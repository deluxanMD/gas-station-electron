import type { DISPATCH_TABS } from './constants';

export type DispatchTabId = (typeof DISPATCH_TABS)[number]['id'];

export interface DispatchScreenProps {
  onExit: () => void;
}
