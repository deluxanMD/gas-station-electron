export interface ConfigurationScreenProps {
  onExit: () => void;
}

export interface UseScratchBillSettings {
  // Every bill that can be shown, in sheet order.
  bills: readonly number[];
  visible: readonly number[];
  toggle: (bill: number) => void;
  showAll: () => void;
  // Set when the last shown bill was refused, as the step needs at least one.
  notice: string | null;
}
